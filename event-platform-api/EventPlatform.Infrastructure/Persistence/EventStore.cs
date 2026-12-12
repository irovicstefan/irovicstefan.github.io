using EventPlatform.Application.Features.Events;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

internal sealed class EventStore(EventPlatformDbContext db) : IEventStore
{
    public async Task<IReadOnlyList<EventSummary>> ListAsync(Guid userId, CancellationToken cancellationToken) =>
        await ForUser(userId).ToListAsync(cancellationToken);

    public Task<EventSummary?> FindAsync(Guid userId, Guid eventId, CancellationToken cancellationToken) =>
        ForUser(userId, eventId).SingleOrDefaultAsync(cancellationToken);

    public Task<bool> RenameAsync(Guid eventId, string name, CancellationToken cancellationToken) =>
        WriteAsync(eventId, () => db.Events.Where(item => item.Id == eventId)
            .ExecuteUpdateAsync(setters => setters.SetProperty(item => item.Name, name), cancellationToken), cancellationToken);

    public Task<bool> DeleteAsync(Guid eventId, Guid actorId, DateTimeOffset now, CancellationToken cancellationToken) =>
        WriteAsync(eventId, () => db.SoftDeleteEventAsync(eventId, actorId, now, cancellationToken), cancellationToken);

    private async Task<bool> WriteAsync(Guid eventId, Func<Task> write, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (!await db.LockEventAsync(eventId, cancellationToken))
            return false;

        await write();
        await transaction.CommitAsync(cancellationToken);
        return true;
    }

    private IQueryable<EventSummary> ForUser(Guid userId, Guid? eventId = null) =>
        from membership in db.EventMemberships
        where membership.UserId == userId && membership.IsActive &&
            EventPermissions.ReadRoles.Contains(membership.Role) &&
            (eventId == null || membership.EventId == eventId)
        join item in db.Events on membership.EventId equals item.Id
        orderby item.Date, item.Id
        select new EventSummary(item.Id, item.Name, item.Date, membership.Role);
}
