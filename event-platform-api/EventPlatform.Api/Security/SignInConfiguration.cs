using System.Security.Cryptography;
using EventPlatform.Application.Features.Auth;
using EventPlatform.Infrastructure.Auth;

namespace EventPlatform.Api.Security;

// Reads and checks the sign-in settings at startup (plan 16.8). Development works without any of them:
// a random code key, Mailpit from docker-compose.yml, no bot check. Outside Development they are required.
internal static class SignInConfiguration
{
    private const int MinimumSecretLength = 32;

    internal static AuthSettings ReadAuthSettings(IConfiguration configuration, IWebHostEnvironment environment, out bool generatedSecret)
    {
        var settings = configuration.GetSection(AuthSettings.SectionName).Get<AuthSettings>() ?? new AuthSettings();
        generatedSecret = false;
        if (settings.CodeSecret is { Length: >= MinimumSecretLength })
            return settings;
        if (!environment.IsDevelopment())
            throw new InvalidOperationException($"Auth:CodeSecret of at least {MinimumSecretLength} characters is required outside Development.");

        generatedSecret = true;
        return settings with { CodeSecret = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)) };
    }

    // Read first: the email links and the origin check of the sign-in depend on it.
    internal static PublicOrigin ReadPublicOrigin(IConfiguration configuration, IWebHostEnvironment environment)
    {
        if (!Uri.TryCreate(configuration["PublicOrigin"], UriKind.Absolute, out var origin) ||
            (origin.Scheme != Uri.UriSchemeHttps && !(environment.IsDevelopment() && origin.Scheme == Uri.UriSchemeHttp && origin.IsLoopback)) ||
            origin.AbsolutePath != "/" || origin.Query.Length > 0 || origin.Fragment.Length > 0 || origin.UserInfo.Length > 0)
            throw new InvalidOperationException(
                "PublicOrigin is missing or invalid. Set it to the browser-facing application origin: https://… in production, " +
                "http://localhost:4200 in Development.");

        return new PublicOrigin(origin);
    }

    internal static EmailSettings ReadEmailSettings(IConfiguration configuration, IWebHostEnvironment environment, PublicOrigin origin)
    {
        var section = configuration.GetSection(EmailSettings.SectionName);
        if (!environment.IsDevelopment() && (string.IsNullOrWhiteSpace(section["Host"]) || string.IsNullOrWhiteSpace(section["From"])))
            throw new InvalidOperationException("Email:Host and Email:From are required outside Development.");

        var settings = section.Get<EmailSettings>() ?? new EmailSettings();
        return settings with { PublicOrigin = origin.Uri };
    }

    // Outside Development a token counts only when it was solved on the public host.
    internal static TurnstileSettings ReadTurnstileSettings(IConfiguration configuration, IWebHostEnvironment environment, PublicOrigin origin)
    {
        var settings = configuration.GetSection(TurnstileSettings.SectionName).Get<TurnstileSettings>() ?? new TurnstileSettings();
        if (environment.IsDevelopment())
            return settings with { ExpectedHostname = null };
        if (!settings.IsEnabled)
            throw new InvalidOperationException("Turnstile:SiteKey and Turnstile:SecretKey are required outside Development.");
        return settings with { ExpectedHostname = origin.Uri.IdnHost };
    }
}
