using EventPlatform.Application.Features.Halls;
using EventPlatform.Application.Features.Seating;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

internal sealed class EventLayoutStore(EventPlatformDbContext db) : IEventLayoutStore
{
    public async Task<EventLayouts?> FindAsync(Guid eventId, Guid? venueId, int itemLimit, CancellationToken cancellationToken)
    {
        if (!await db.Events.OfVenue(venueId).AnyAsync(item => item.Id == eventId, cancellationToken))
            return null;

        var layouts = await db.EventLayouts.AsNoTracking().Where(layout => layout.EventId == eventId).ToListAsync(cancellationToken);
        if (layouts.Count == 0)
            return new EventLayouts(eventId, [], itemLimit);

        // A hall may have been deleted after the copy; the layout still names it.
        var hallIds = layouts.Select(layout => layout.HallId).ToList();
        var halls = await db.HallsWithDeleted().AsNoTracking()
            .Where(hall => hallIds.Contains(hall.Id))
            .ToDictionaryAsync(hall => hall.Id, cancellationToken);

        var layoutIds = layouts.Select(layout => layout.Id).ToList();
        var items = (await db.EventLayoutItems.AsNoTracking()
                .Where(item => layoutIds.Contains(item.EventLayoutId))
                .OrderBy(item => item.Y).ThenBy(item => item.X)
                .ToListAsync(cancellationToken))
            .ToLookup(item => item.EventLayoutId);

        var seated = await SeatedAsync(eventId, cancellationToken);
        var details = layouts
            .Select(layout =>
            {
                var hall = halls[layout.HallId];
                return new EventLayoutDetail(
                    layout.Id,
                    new EventLayoutHall(hall.Id, hall.Name, hall.Level, hall.IsStepFree,
                        hall.DeletedAtUtc == null && hall.LayoutVersion != layout.HallVersion, hall.DeletedAtUtc != null),
                    layout.Columns, layout.Rows, layout.Version,
                    items[layout.Id].Select(item =>
                    {
                        var guests = seated.GetValueOrDefault(item.Id);
                        return new EventLayoutEntry(item.Id, item.Type, item.Label, item.Name, item.X, item.Y,
                            item.Width, item.Height, item.MaxSeats, item.IsSpecial, item.IsUnused, guests.Guests, guests.Seats);
                    }).ToList());
            })
            .OrderBy(layout => layout.Hall.Name, StringComparer.CurrentCultureIgnoreCase).ThenBy(layout => layout.Id)
            .ToList();
        return new EventLayouts(eventId, details, itemLimit);
    }

    public Task<EventLayoutChange> AddHallAsync(
        Guid eventId, Guid? venueId, Guid hallId, Guid actorId, DateTimeOffset now, CancellationToken cancellationToken) =>
        WriteAsync(eventId, venueId, async () =>
        {
            var eventVenueId = await db.Events.Where(item => item.Id == eventId)
                .Select(item => item.VenueOrganizationId!.Value).SingleAsync(cancellationToken);
            // A hall of the event's venue; the lock keeps its scheme as it is until the copy is saved.
            if (await db.LockVenueHallsAsync(eventVenueId, [hallId], cancellationToken) is not [var hall])
                return EventLayoutChange.NotFound;
            if (await db.EventLayouts.AnyAsync(layout => layout.EventId == eventId && layout.HallId == hallId, cancellationToken))
                return EventLayoutChange.Changed;

            await db.AddLayoutAsync(eventId, hall, actorId, now, cancellationToken);
            return EventLayoutChange.Done;
        }, cancellationToken);

    // Only while no guest is seated in the hall (plan 8.5), so no seated guest loses the table.
    public Task<EventLayoutChange> RetakeAsync(
        Guid eventId, Guid? venueId, Guid layoutId, int expectedVersion, Guid actorId, DateTimeOffset now,
        CancellationToken cancellationToken) =>
        WriteAsync(eventId, venueId, async () =>
        {
            var layout = await FindLayoutAsync(eventId, layoutId, cancellationToken);
            if (layout is null)
                return EventLayoutChange.NotFound;
            if (layout.Version != expectedVersion)
                return EventLayoutChange.Changed;
            if (await HasGuestsAsync(layoutId, cancellationToken))
                return EventLayoutChange.LayoutHasGuests;

            // A deleted hall has no scheme to take any more.
            if (!await db.LockHallAsync(layout.HallId, cancellationToken))
                return EventLayoutChange.NotFound;

            var hall = await db.Halls.AsNoTracking().SingleAsync(hall => hall.Id == layout.HallId, cancellationToken);
            await db.CopyHallAsync(layout, hall, actorId, now, cancellationToken);
            layout.Version++;
            return EventLayoutChange.Done;
        }, cancellationToken);

    // A table with seated guests may move, but stays a table with at least the seats its guests take.
    public Task<EventLayoutChange> SaveAsync(
        Guid eventId, Guid? venueId, Guid layoutId, int expectedVersion, int columns, int rows, IReadOnlyList<HallLayoutItem> items,
        Guid actorId, DateTimeOffset now, CancellationToken cancellationToken) =>
        WriteAsync(eventId, venueId, async () =>
        {
            var layout = await FindLayoutAsync(eventId, layoutId, cancellationToken);
            if (layout is null)
                return EventLayoutChange.NotFound;
            if (layout.Version != expectedVersion)
                return EventLayoutChange.Changed;

            var existing = await db.EventLayoutItems.Where(item => item.EventLayoutId == layoutId)
                .ToDictionaryAsync(item => item.Id, cancellationToken);
            var seated = await SeatedAsync(eventId, cancellationToken);
            foreach (var item in items)
            {
                // An id the layout does not have (e.g. of an item removed meanwhile) starts a new item.
                var target = item.Id is { } id && existing.Remove(id, out var found) ? found : null;
                if (target is not null && seated.TryGetValue(target.Id, out var guests) &&
                    (!item.Type.IsTable() || (item.MaxSeats ?? 0) < guests.Seats))
                    return EventLayoutChange.TableHasGuests;
                if (target is null)
                {
                    target = new EventLayoutItem { EventLayoutId = layoutId };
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

            if (existing.Keys.Any(seated.ContainsKey))
                return EventLayoutChange.TableHasGuests;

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

    // Only while no guest is seated in the hall (plan 8.5).
    public Task<EventLayoutChange> RemoveAsync(
        Guid eventId, Guid? venueId, Guid layoutId, Guid actorId, DateTimeOffset now, CancellationToken cancellationToken) =>
        WriteAsync(eventId, venueId, async () =>
        {
            var layout = await FindLayoutAsync(eventId, layoutId, cancellationToken);
            if (layout is null)
                return EventLayoutChange.NotFound;
            if (await HasGuestsAsync(layoutId, cancellationToken))
                return EventLayoutChange.LayoutHasGuests;

            foreach (var item in await db.EventLayoutItems.Where(item => item.EventLayoutId == layoutId).ToListAsync(cancellationToken))
            {
                item.DeletedAtUtc = now;
                item.DeletedByUserId = actorId;
            }

            layout.DeletedAtUtc = now;
            layout.DeletedByUserId = actorId;
            return EventLayoutChange.Done;
        }, cancellationToken);

    // A table with seated guests stays in use.
    public Task<EventLayoutChange> SetTableUnusedAsync(
        Guid eventId, Guid? venueId, Guid tableId, bool isUnused, CancellationToken cancellationToken) =>
        ChangeTableAsync(eventId, venueId, tableId, async table =>
        {
            if (isUnused && await db.Guests.AnyAsync(guest => guest.TableId == table.Id, cancellationToken))
                return EventLayoutChange.TableHasGuests;

            table.IsUnused = isUnused;
            return EventLayoutChange.Done;
        }, cancellationToken);

    public async Task<bool> SetTableNameAsync(Guid eventId, Guid tableId, string? name, CancellationToken cancellationToken) =>
        await ChangeTableAsync(eventId, null, tableId, table =>
        {
            table.Name = name;
            return Task.FromResult(EventLayoutChange.Done);
        }, cancellationToken) == EventLayoutChange.Done;

    private Task<EventLayoutChange> ChangeTableAsync(
        Guid eventId, Guid? venueId, Guid tableId, Func<EventLayoutItem, Task<EventLayoutChange>> change,
        CancellationToken cancellationToken) =>
        WriteAsync(eventId, venueId, async () =>
        {
            // A table of a hall the event still has (the soft-delete filter hides removed layouts).
            var table = await db.EventLayoutItems.SingleOrDefaultAsync(item =>
                item.Id == tableId && HallItemTypes.Tables.Contains(item.Type) &&
                db.EventLayouts.Any(layout => layout.Id == item.EventLayoutId && layout.EventId == eventId), cancellationToken);
            return table is null ? EventLayoutChange.NotFound : await change(table);
        }, cancellationToken);

    // The guests seated at each table of the event and the seats they take; tables without guests are missing.
    private async Task<Dictionary<Guid, TableGuests>> SeatedAsync(Guid eventId, CancellationToken cancellationToken) =>
        await db.Guests.AsNoTracking()
            .Where(guest => guest.EventId == eventId && guest.TableId != null)
            .GroupBy(guest => guest.TableId!.Value)
            .Select(group => new { TableId = group.Key, Guests = group.Count(), Seats = group.Count(guest => guest.NeedsSeat) })
            .ToDictionaryAsync(row => row.TableId, row => new TableGuests(row.Guests, row.Seats), cancellationToken);

    private Task<bool> HasGuestsAsync(Guid layoutId, CancellationToken cancellationToken) =>
        db.Guests.AnyAsync(guest =>
            db.EventLayoutItems.Any(item => item.Id == guest.TableId && item.EventLayoutId == layoutId), cancellationToken);

    private Task<EventLayout?> FindLayoutAsync(Guid eventId, Guid layoutId, CancellationToken cancellationToken) =>
        db.EventLayouts.SingleOrDefaultAsync(layout => layout.Id == layoutId && layout.EventId == eventId, cancellationToken);

    // Runs a change to the halls of an event in scope under the event row lock, so the venue's saves,
    // new copies, added and removed halls and the per-table choices serialize; saves and commits only a
    // change that is done.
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

    private readonly record struct TableGuests(int Guests, int Seats);
}
