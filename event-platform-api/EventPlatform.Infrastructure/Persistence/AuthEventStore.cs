using EventPlatform.Application.Features.Auth;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

internal sealed class AuthEventStore(EventPlatformDbContext db) : IAuthEventStore
{
    public async Task AddAsync(AuthEvent item, CancellationToken cancellationToken)
    {
        db.AuthEvents.Add(item);
        await db.SaveChangesAsync(cancellationToken);
    }

    public async Task<(int Count, DateTimeOffset? Latest)> SummarizeAsync(
        string email, AuthEventKind kind, DateTimeOffset since, CancellationToken cancellationToken)
    {
        var events = db.AuthEvents.Where(item => item.Email == email && item.Kind == kind && item.OccurredAtUtc >= since);
        return (await events.CountAsync(cancellationToken), await events.MaxAsync(item => (DateTimeOffset?)item.OccurredAtUtc, cancellationToken));
    }
}
