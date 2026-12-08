namespace EventPlatform.Application.Features.Auth;

public interface IUserSessionStore
{
    Task CreateAsync(UserSession session, CancellationToken cancellationToken);
    // The open session (not revoked or expired) and its account; null otherwise.
    Task<(UserSession Session, AppUser User)?> FindOpenAsync(Guid sessionId, DateTimeOffset now, CancellationToken cancellationToken);
    // Records the use and moves the expiry.
    Task TouchAsync(Guid sessionId, DateTimeOffset now, DateTimeOffset expiresAtUtc, CancellationToken cancellationToken);
    // False when the account has no such open session.
    Task<bool> RevokeAsync(Guid userId, Guid sessionId, DateTimeOffset now, CancellationToken cancellationToken);
    // Every open session of the account, except `keepSessionId`.
    Task<int> RevokeAllAsync(Guid userId, Guid? keepSessionId, DateTimeOffset now, CancellationToken cancellationToken);
}
