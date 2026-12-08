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

    internal static EmailSettings ReadEmailSettings(IConfiguration configuration, IWebHostEnvironment environment)
    {
        var section = configuration.GetSection(EmailSettings.SectionName);
        if (!environment.IsDevelopment() && (string.IsNullOrWhiteSpace(section["Host"]) || string.IsNullOrWhiteSpace(section["From"])))
            throw new InvalidOperationException("Email:Host and Email:From are required outside Development.");

        var settings = section.Get<EmailSettings>() ?? new EmailSettings();
        return settings with { PublicOrigin = new Uri(configuration["PublicOrigin"]!) };
    }

    internal static TurnstileSettings ReadTurnstileSettings(IConfiguration configuration, IWebHostEnvironment environment)
    {
        var settings = configuration.GetSection(TurnstileSettings.SectionName).Get<TurnstileSettings>() ?? new TurnstileSettings();
        if (!settings.IsEnabled && !environment.IsDevelopment())
            throw new InvalidOperationException("Turnstile:SiteKey and Turnstile:SecretKey are required outside Development.");
        return settings;
    }
}
