using EventPlatform.Application.Features.Events;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

internal sealed class EventReader(EventPlatformDbContext db) : IEventReader
{
    public async Task<IReadOnlyList<EventSummary>> ListAsync(Guid userId, CancellationToken cancellationToken) =>
        await ForUser(userId).ToListAsync(cancellationToken);

    public Task<EventSummary?> FindAsync(Guid userId, Guid eventId, CancellationToken cancellationToken) =>
        ForUser(userId, eventId).SingleOrDefaultAsync(cancellationToken);

    private IQueryable<EventSummary> ForUser(Guid userId, Guid? eventId = null) =>
        from membership in db.EventMemberships
        where membership.UserId == userId && membership.IsActive &&
            EventPermissions.ReadRoles.Contains(membership.Role) &&
            (eventId == null || membership.EventId == eventId)
        join item in db.Events on membership.EventId equals item.Id
        orderby item.Date, item.Id
        select new EventSummary(item.Id, item.Name, item.Date, membership.Role);
}
