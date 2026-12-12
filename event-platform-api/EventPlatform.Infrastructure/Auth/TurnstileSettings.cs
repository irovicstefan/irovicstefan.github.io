namespace EventPlatform.Infrastructure.Auth;

// Cloudflare Turnstile (plan 16.8), bound from the "Turnstile" configuration section. Without a secret
// key the bot check is off (development); production requires both keys.
public sealed record TurnstileSettings
{
    public const string SectionName = "Turnstile";

    // Public: the web app shows the widget with it.
    public string? SiteKey { get; init; }
    public string? SecretKey { get; init; }

    // The host the widget must have been solved on: the host of PublicOrigin, set by the API outside
    // Development. Null in Development, where Cloudflare's test keys answer with a placeholder host
    // and action, so neither is checked there.
    public string? ExpectedHostname { get; init; }

    public bool IsEnabled => !string.IsNullOrWhiteSpace(SiteKey) && !string.IsNullOrWhiteSpace(SecretKey);
}
