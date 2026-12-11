using EventPlatform.Application.Features.Halls;
using EventPlatform.Application.Features.Seating;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

internal sealed class EventLayoutStore(EventPlatformDbContext db) : IEventLayoutStore
{
    public async Task<EventLayoutDetail?> FindAsync(Guid eventId, Guid? venueId, int itemLimit, CancellationToken cancellationToken)
    {
        var layout = await db.EventLayouts.AsNoTracking()
            .SingleOrDefaultAsync(item => item.EventId == eventId && db.Events.OfVenue(venueId).Any(evt => evt.Id == eventId), cancellationToken);
        if (layout is null)
            return null;

        // The hall may have been deleted after the copy; the layout still names it.
        var hall = await db.HallsWithDeleted().AsNoTracking()
            .Where(hall => hall.Id == layout.HallId)
            .Select(hall => new EventLayoutHall(hall.Id, hall.Name, hall.Level, hall.IsStepFree,
                hall.DeletedAtUtc == null && hall.LayoutVersion != layout.HallVersion))
            .SingleAsync(cancellationToken);

        var items = await db.EventLayoutItems.AsNoTracking()
            .Where(item => item.EventId == eventId)
            .OrderBy(item => item.Y).ThenBy(item => item.X)
            .Select(item => new EventLayoutEntry(item.Id, item.Type, item.Label, item.Name, item.X, item.Y, item.Width, item.Height,
                item.MaxSeats, item.IsSpecial, item.IsUnused))
            .ToListAsync(cancellationToken);
        return new EventLayoutDetail(eventId, hall, layout.Columns, layout.Rows, layout.Version, items, itemLimit);
    }

    // Seated guests come with P1-11; from then on a copy is taken again only while no guest is seated.
    public Task<EventLayoutChange> CopyHallAsync(
        Guid eventId, Guid? venueId, Guid hallId, int? expectedVersion, Guid actorId, DateTimeOffset now,
        CancellationToken cancellationToken) =>
        WriteAsync(eventId, venueId, async () =>
        {
            var version = await db.EventLayouts.Where(layout => layout.EventId == eventId)
                .Select(layout => (int?)layout.Version).SingleOrDefaultAsync(cancellationToken);
            if (version != expectedVersion)
                return EventLayoutChange.Changed;

            // A hall of the event's venue; the lock keeps its scheme as it is until the copy is saved.
            if (!await db.LockHallAsync(hallId, cancellationToken))
                return EventLayoutChange.NotFound;

            var hall = await db.Halls.AsNoTracking().SingleOrDefaultAsync(hall => hall.Id == hallId &&
                db.Events.Any(evt => evt.Id == eventId && evt.VenueOrganizationId == hall.VenueOrganizationId), cancellationToken);
            if (hall is null)
                return EventLayoutChange.NotFound;

            await db.CopyHallAsync(eventId, hall, actorId, now, cancellationToken);
            return EventLayoutChange.Done;
        }, cancellationToken);

    // Seated guests come with P1-11; from then on a table with guests is not removed and its most seats
    // do not go below the guests seated at it.
    public Task<EventLayoutChange> SaveAsync(
        Guid eventId, Guid? venueId, int expectedVersion, int columns, int rows, IReadOnlyList<HallLayoutItem> items,
        Guid actorId, DateTimeOffset now, CancellationToken cancellationToken) =>
        WriteAsync(eventId, venueId, async () =>
        {
            var layout = await db.EventLayouts.SingleOrDefaultAsync(layout => layout.EventId == eventId, cancellationToken);
            if (layout is null)
                return EventLayoutChange.NotFound;
            if (layout.Version != expectedVersion)
                return EventLayoutChange.Changed;

            var existing = await db.EventLayoutItems.Where(item => item.EventId == eventId).ToDictionaryAsync(item => item.Id, cancellationToken);
            foreach (var item in items)
            {
                // An id the layout does not have (e.g. of an item removed meanwhile) starts a new item.
                var target = item.Id is { } id && existing.Remove(id, out var found) ? found : null;
                if (target is null)
                {
                    target = new EventLayoutItem { EventId = eventId };
                    db.EventLayoutItems.Add(target);
                }

                target.Type = item.Type;
                target.Label = item.Label;
                target.X = item.X;
                target.Y = item.Y;
                target.Width = item.Width;
                target.Height = item.Height;
                target.MaxSeats = item.MaxSeats;
                target.IsSpecial = item.IsSpecial;
                // A table turned into a landmark keeps no table choices.
                if (!item.Type.IsTable())
                {
                    target.Name = null;
                    target.IsUnused = false;
                }
            }

            foreach (var removed in existing.Values)
            {
                removed.DeletedAtUtc = now;
                removed.DeletedByUserId = actorId;
            }

            layout.Columns = columns;
            layout.Rows = rows;
            layout.Version++;
            return EventLayoutChange.Done;
        }, cancellationToken);

    public async Task<bool> SetTableUnusedAsync(
        Guid eventId, Guid? venueId, Guid tableId, bool isUnused, CancellationToken cancellationToken) =>
        await ChangeTableAsync(eventId, venueId, tableId, table => table.IsUnused = isUnused, cancellationToken) == EventLayoutChange.Done;

    public async Task<bool> SetTableNameAsync(Guid eventId, Guid tableId, string? name, CancellationToken cancellationToken) =>
        await ChangeTableAsync(eventId, null, tableId, table => table.Name = name, cancellationToken) == EventLayoutChange.Done;

    private Task<EventLayoutChange> ChangeTableAsync(
        Guid eventId, Guid? venueId, Guid tableId, Action<EventLayoutItem> change, CancellationToken cancellationToken) =>
        WriteAsync(eventId, venueId, async () =>
        {
            var table = await db.EventLayoutItems.SingleOrDefaultAsync(item =>
                item.Id == tableId && item.EventId == eventId && HallItemTypes.Tables.Contains(item.Type), cancellationToken);
            if (table is null)
                return EventLayoutChange.NotFound;

            change(table);
            return EventLayoutChange.Done;
        }, cancellationToken);

    // Runs a change to the layout of an event in scope under the event row lock, so the venue's saves,
    // new copies and the per-table choices serialize; saves and commits only a change that is done.
    private async Task<EventLayoutChange> WriteAsync(
        Guid eventId, Guid? venueId, Func<Task<EventLayoutChange>> change, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (!await db.LockEventAsync(eventId, cancellationToken) ||
            !await db.Events.OfVenue(venueId).AnyAsync(item => item.Id == eventId, cancellationToken))
            return EventLayoutChange.NotFound;

        var result = await change();
        if (result != EventLayoutChange.Done)
            return result;

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return result;
    }
}
