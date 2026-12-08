using System.Net.Http.Json;
using EventPlatform.Application.Features.Auth;
using Microsoft.Extensions.Logging;

namespace EventPlatform.Infrastructure.Auth;

// Verifies the Turnstile token of a code request with Cloudflare. Fails closed: when Cloudflare cannot
// be reached, the request is refused and the person tries again.
internal sealed class TurnstileBotCheck(HttpClient http, TurnstileSettings settings, ILogger<TurnstileBotCheck> logger) : IBotCheck
{
    private static readonly Uri VerifyUrl = new("https://challenges.cloudflare.com/turnstile/v0/siteverify");

    public async Task<bool> PassesAsync(string? token, string? ipAddress, CancellationToken cancellationToken)
    {
        if (!settings.IsEnabled)
            return true;
        if (string.IsNullOrWhiteSpace(token) || token.Length > 2048)
            return false;

        var form = new Dictionary<string, string> { ["secret"] = settings.SecretKey!, ["response"] = token };
        if (!string.IsNullOrEmpty(ipAddress))
            form["remoteip"] = ipAddress;
        try
        {
            using var response = await http.PostAsync(VerifyUrl, new FormUrlEncodedContent(form), cancellationToken);
            response.EnsureSuccessStatusCode();
            var result = await response.Content.ReadFromJsonAsync<SiteVerifyResponse>(cancellationToken);
            return result?.Success == true;
        }
        catch (Exception exception) when (exception is HttpRequestException or TaskCanceledException { CancellationToken.IsCancellationRequested: false })
        {
            logger.LogWarning(exception, "Turnstile could not verify a sign-in request.");
            return false;
        }
    }

    private sealed record SiteVerifyResponse(bool Success);
}
