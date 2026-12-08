namespace EventPlatform.Application.Features.Auth;

// One sign-in request (plan 16.8): a six-digit code and a link token sent to an email address. Only
// keyed hashes are stored. Either the code or the link signs in, once, before ExpiresAtUtc; too many
// wrong codes or a newer request end it. A sign-in record with its own lifecycle, not soft-deleted;
// old rows are removed by retention.
public sealed class LoginChallenge
{
    public const int MaxReturnUrlLength = 512;
    public const int MaxIpAddressLength = 45;

    public Guid Id { get; init; } = Guid.NewGuid();
    public required string Email { get; init; }
    public required byte[] CodeHash { get; init; }
    public required byte[] TokenHash { get; init; }
    // Where the person goes after signing in, also when the link is opened on another device.
    public string? ReturnUrl { get; init; }
    public string? RequestedFromIp { get; init; }
    public DateTimeOffset CreatedAtUtc { get; init; }
    public DateTimeOffset ExpiresAtUtc { get; init; }
    public int FailedAttempts { get; set; }
    public DateTimeOffset? ConsumedAtUtc { get; set; }
    // Ended without a sign-in: replaced by a newer request or locked by wrong codes.
    public DateTimeOffset? InvalidatedAtUtc { get; set; }
}
