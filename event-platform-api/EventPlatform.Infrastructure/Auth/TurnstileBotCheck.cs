using System.Net.Http.Json;
using EventPlatform.Application.Features.Auth;
using Microsoft.Extensions.Logging;

namespace EventPlatform.Infrastructure.Auth;

// Verifies the Turnstile token of a code request with Cloudflare. Fails closed: when Cloudflare cannot
// be reached, the request is refused and the person tries again. Outside Development the token must
// also come from our own host and the expected form (action), so a token solved on another site or
// form does not pass.
internal sealed class TurnstileBotCheck(HttpClient http, TurnstileSettings settings, ILogger<TurnstileBotCheck> logger) : IBotCheck
{
    private static readonly Uri VerifyUrl = new("https://challenges.cloudflare.com/turnstile/v0/siteverify");

    public async Task<bool> PassesAsync(string? token, string action, string? ipAddress, CancellationToken cancellationToken)
    {
        if (!settings.IsEnabled)
            return true;
        if (string.IsNullOrWhiteSpace(token) || token.Length > 2048)
            return false;

        var form = new Dictionary<string, string> { ["secret"] = settings.SecretKey!, ["response"] = token };
        if (!string.IsNullOrEmpty(ipAddress))
            form["remoteip"] = ipAddress;
        SiteVerifyResponse? result;
        try
        {
            using var response = await http.PostAsync(VerifyUrl, new FormUrlEncodedContent(form), cancellationToken);
            response.EnsureSuccessStatusCode();
            result = await response.Content.ReadFromJsonAsync<SiteVerifyResponse>(cancellationToken);
        }
        catch (Exception exception) when (exception is HttpRequestException or TaskCanceledException { CancellationToken.IsCancellationRequested: false })
        {
            logger.LogWarning(exception, "Turnstile could not verify a sign-in request.");
            return false;
        }

        if (result?.Success != true)
            return false;
        if (settings.ExpectedHostname is not { } hostname)
            return true;
        if (string.Equals(result.Hostname, hostname, StringComparison.OrdinalIgnoreCase) && result.Action == action)
            return true;

        // A valid token from elsewhere is worth noticing: someone reuses our site key or replays tokens.
        logger.LogWarning("Turnstile token for host {Hostname} and action {Action} refused; expected {ExpectedHostname} and {ExpectedAction}.",
            result.Hostname, result.Action, hostname, action);
        return false;
    }

    private sealed record SiteVerifyResponse(bool Success, string? Hostname, string? Action);
}
