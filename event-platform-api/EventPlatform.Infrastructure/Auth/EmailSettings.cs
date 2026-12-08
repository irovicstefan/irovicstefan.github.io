namespace EventPlatform.Infrastructure.Auth;

// Outgoing email over SMTP (plan 16.8), bound from the "Email" configuration section. The defaults
// are Mailpit from docker-compose.yml, for development; production sets the provider's SMTP server.
// SMTP keeps the provider replaceable by configuration alone.
public sealed record EmailSettings
{
    public const string SectionName = "Email";

    public string Host { get; init; } = "localhost";
    public int Port { get; init; } = 1025;
    public string? UserName { get; init; }
    public string? Password { get; init; }
    // None (Mailpit), StartTls (port 587) or SslOnConnect (port 465).
    public EmailSecurity Security { get; init; } = EmailSecurity.None;
    public string From { get; init; } = "Event Platform <no-reply@localhost>";
    // The browser-facing origin of the app; links in emails point there. Set from PublicOrigin.
    public Uri? PublicOrigin { get; init; }
}
