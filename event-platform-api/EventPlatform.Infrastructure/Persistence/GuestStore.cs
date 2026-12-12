using EventPlatform.Application.Features.Guests;
using EventPlatform.Application.Features.Halls;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

internal sealed class GuestStore(EventPlatformDbContext db) : IGuestStore
{
    public async Task<IReadOnlyList<Guest>?> ListAsync(Guid eventId, Guid? venueId, CancellationToken cancellationToken)
    {
        var events = venueId is null ? db.Events : db.Events.OfVenue(venueId);
        if (!await events.AnyAsync(item => item.Id == eventId, cancellationToken))
            return null;

        return await db.Guests.AsNoTracking().Where(guest => guest.EventId == eventId).ToListAsync(cancellationToken);
    }

    public Task<GuestChange> CreateAsync(Guest guest, int guestLimit, CancellationToken cancellationToken) =>
        WriteAsync(guest.EventId, async () =>
        {
            if (await db.Guests.CountAsync(item => item.EventId == guest.EventId, cancellationToken) >= guestLimit)
                return GuestChange.LimitReached;

            db.Guests.Add(guest);
            return GuestChange.Done;
        }, cancellationToken);

    public Task<GuestChange> UpdateAsync(Guid eventId, Guid guestId, GuestDetails details, CancellationToken cancellationToken) =>
        WriteAsync(eventId, async () =>
        {
            if (await db.Guests.SingleOrDefaultAsync(guest => guest.Id == guestId && guest.EventId == eventId, cancellationToken) is not
                { } guest)
                return GuestChange.NotFound;

            details.ApplyTo(guest);
            return GuestChange.Done;
        }, cancellationToken);

    // A guest who is no longer coming leaves the table (Guest.TableId).
    public Task<GuestChange> SetStatusAsync(
        Guid eventId, IReadOnlyCollection<Guid> guestIds, GuestStatus status, CancellationToken cancellationToken) =>
        WriteAsync(eventId, async () =>
        {
            await db.Guests.Where(guest => guest.EventId == eventId && guestIds.Contains(guest.Id))
                .ExecuteUpdateAsync(setters =>
                {
                    setters.SetProperty(guest => guest.Status, status);
                    if (status == GuestStatus.NotComing)
                        setters.SetProperty(guest => guest.TableId, (Guid?)null);
                }, cancellationToken);
            return GuestChange.Done;
        }, cancellationToken);

    // SQL reads every SET expression from the row as it was, so the note test sees the old meal.
    public Task<GuestChange> SetMealAsync(
        Guid eventId, IReadOnlyCollection<Guid> guestIds, bool needsMeal, GuestMeal meal, CancellationToken cancellationToken) =>
        WriteAsync(eventId, async () =>
        {
            await db.Guests.Where(guest => guest.EventId == eventId && guestIds.Contains(guest.Id))
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(guest => guest.NeedsMeal, needsMeal)
                    .SetProperty(guest => guest.Meal, meal)
                    .SetProperty(guest => guest.MealNote,
                        guest => meal == GuestMeal.Other && guest.Meal == GuestMeal.Other ? guest.MealNote : null),
                    cancellationToken);
            return GuestChange.Done;
        }, cancellationToken);

    // The table must be a table of a hall the event still has (the soft-delete filter hides removed halls
    // and tables), so the lock keeps it there until the guests are seated.
    public Task<GuestChange> SetTableAsync(
        Guid eventId, IReadOnlyCollection<Guid> guestIds, Guid? tableId, CancellationToken cancellationToken) =>
        WriteAsync(eventId, async () =>
        {
            if (tableId is not null)
            {
                var table = await db.EventLayoutItems.AsNoTracking()
                    .Where(item => item.Id == tableId && HallItemTypes.Tables.Contains(item.Type) &&
                        db.EventLayouts.Any(layout => layout.Id == item.EventLayoutId && layout.EventId == eventId))
                    .Select(item => new { item.IsUnused })
                    .SingleOrDefaultAsync(cancellationToken);
                if (table is null)
                    return GuestChange.NotFound;
                if (table.IsUnused)
                    return GuestChange.TableUnused;
            }

            await db.Guests.Where(guest => guest.EventId == eventId && guestIds.Contains(guest.Id) && guest.Status != GuestStatus.NotComing)
                .ExecuteUpdateAsync(setters => setters.SetProperty(guest => guest.TableId, tableId), cancellationToken);
            return GuestChange.Done;
        }, cancellationToken);

    public Task<GuestChange> DeleteAsync(
        Guid eventId, IReadOnlyCollection<Guid> guestIds, Guid actorId, DateTimeOffset now, CancellationToken cancellationToken) =>
        WriteAsync(eventId, async () =>
        {
            await db.Guests.Where(guest => guest.EventId == eventId && guestIds.Contains(guest.Id))
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(guest => guest.DeletedAtUtc, now)
                    .SetProperty(guest => guest.DeletedByUserId, actorId), cancellationToken);
            return GuestChange.Done;
        }, cancellationToken);

    // Locks the event row (RowLocks), so concurrent writes to one list serialize; a deleted event is not found.
    private async Task<GuestChange> WriteAsync(Guid eventId, Func<Task<GuestChange>> change, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (!await db.LockEventAsync(eventId, cancellationToken))
            return GuestChange.NotFound;

        var result = await change();
        if (result != GuestChange.Done)
            return result;

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return result;
    }
}
