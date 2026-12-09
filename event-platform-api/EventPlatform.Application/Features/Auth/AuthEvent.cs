namespace EventPlatform.Application.Features.Auth;

// The sign-in record (plan 16.8): what happened, for which account or address, from where. Never
// holds codes or tokens. Kept 90 days, then removed by retention (plan 18.1, AC-24).
public sealed class AuthEvent
{
    // An IPv6 address in text form.
    public const int MaxIpAddressLength = 45;

    public long Id { get; init; }
    public DateTimeOffset OccurredAtUtc { get; init; }
    public AuthEventKind Kind { get; init; }
    public Guid? UserId { get; init; }
    public string? Email { get; init; }
    public string? IpAddress { get; init; }
}
