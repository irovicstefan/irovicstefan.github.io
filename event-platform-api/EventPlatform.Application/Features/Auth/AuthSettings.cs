namespace EventPlatform.Application.Features.Auth;

// Sign-in settings (plan 16.8), bound from the "Auth" configuration section. The defaults are the
// values of the plan; only BootstrapAdminEmail and, outside Development, CodeSecret must be set.
public sealed record AuthSettings
{
    public const string SectionName = "Auth";

    // The first platform admin of an empty system: this address gets the Admin role when it signs in
    // while there is no active admin. Further admins are assigned in the admin portal.
    public string? BootstrapAdminEmail { get; init; }
    // Key of the code hashes (HMAC), at least 32 characters, kept out of the repository. A stolen
    // database alone then does not reveal a code, which has only a million possible values.
    public string? CodeSecret { get; init; }

    public TimeSpan CodeLifetime { get; init; } = TimeSpan.FromMinutes(10);
    public int MaxAttemptsPerCode { get; init; } = 5;
    // Wrong codes for one address within 24 hours before it is locked for AddressLockDuration.
    public int MaxFailedCodesPerAddress { get; init; } = 10;
    public TimeSpan AddressLockDuration { get; init; } = TimeSpan.FromHours(1);
    public TimeSpan ResendDelay { get; init; } = TimeSpan.FromSeconds(60);
    public int MaxCodesPer15Minutes { get; init; } = 3;
    public int MaxCodesPerDay { get; init; } = 10;

    // The same for every account: a session ends 30 days after its last use, and 90 days after the
    // sign-in even when it is used every day, so a stolen cookie does not work forever.
    public TimeSpan SessionIdleTimeout { get; init; } = TimeSpan.FromDays(30);
    public TimeSpan SessionAbsoluteTimeout { get; init; } = TimeSpan.FromDays(90);
    // How often the last use of a session is written, at most.
    public TimeSpan SessionTouchInterval { get; init; } = TimeSpan.FromMinutes(5);
}
