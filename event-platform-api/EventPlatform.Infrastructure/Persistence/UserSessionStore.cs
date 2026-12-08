using EventPlatform.Application.Features.Auth;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

internal sealed class UserSessionStore(EventPlatformDbContext db) : IUserSessionStore
{
    public async Task CreateAsync(UserSession session, CancellationToken cancellationToken)
    {
        db.UserSessions.Add(session);
        await db.SaveChangesAsync(cancellationToken);
    }

    public async Task<(UserSession Session, AppUser User)?> FindOpenAsync(Guid sessionId, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var found = await (
                from session in Open(db.UserSessions.AsNoTracking(), now)
                where session.Id == sessionId
                join user in db.Users.AsNoTracking() on session.UserId equals user.Id
                select new { Session = session, User = user })
            .SingleOrDefaultAsync(cancellationToken);
        return found is null ? null : (found.Session, found.User);
    }

    public Task TouchAsync(Guid sessionId, DateTimeOffset now, DateTimeOffset expiresAtUtc, CancellationToken cancellationToken) =>
        db.UserSessions.Where(session => session.Id == sessionId && session.RevokedAtUtc == null)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(session => session.LastSeenAtUtc, now)
                .SetProperty(session => session.ExpiresAtUtc, expiresAtUtc), cancellationToken);

    public async Task<bool> RevokeAsync(Guid userId, Guid sessionId, DateTimeOffset now, CancellationToken cancellationToken) =>
        await Open(db.UserSessions, now)
            .Where(session => session.UserId == userId && session.Id == sessionId)
            .ExecuteUpdateAsync(setters => setters.SetProperty(session => session.RevokedAtUtc, now), cancellationToken) > 0;

    public Task<int> RevokeAllAsync(Guid userId, Guid? keepSessionId, DateTimeOffset now, CancellationToken cancellationToken) =>
        Open(db.UserSessions, now)
            .Where(session => session.UserId == userId && session.Id != keepSessionId)
            .ExecuteUpdateAsync(setters => setters.SetProperty(session => session.RevokedAtUtc, now), cancellationToken);

    private static IQueryable<UserSession> Open(IQueryable<UserSession> sessions, DateTimeOffset now) =>
        sessions.Where(session => session.RevokedAtUtc == null && session.ExpiresAtUtc > now);
}
