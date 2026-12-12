namespace EventPlatform.Application.Features.Auth;

// A signed-in device (plan 16.8). The session cookie only refers to this row, so a session can be
// ended at once: sign-out, "sign out everywhere else", or a deactivated account. It lasts 30 days from
// its last use and at most 90 days from the sign-in (AuthSettings). A record with its own lifecycle, not soft-deleted.
public sealed class UserSession
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid UserId { get; init; }
    public DateTimeOffset CreatedAtUtc { get; init; }
    // Written at most every few minutes, not on every request.
    public DateTimeOffset LastSeenAtUtc { get; set; }
    public DateTimeOffset ExpiresAtUtc { get; set; }
    public DateTimeOffset? RevokedAtUtc { get; set; }
}
