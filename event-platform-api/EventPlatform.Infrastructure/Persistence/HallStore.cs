using EventPlatform.Application.Features.Halls;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

internal sealed class HallStore(EventPlatformDbContext db) : IHallStore
{
    public async Task<IReadOnlyList<HallSummary>?> ListAsync(Guid venueId, CancellationToken cancellationToken) =>
        !await db.Venues.AnyAsync(venue => venue.Id == venueId, cancellationToken)
            ? null
            : await InVenue(venueId).AsNoTracking()
            .OrderBy(hall => hall.Name).ThenBy(hall => hall.Id)
            .Select(hall => new HallSummary(hall.Id, hall.Name, hall.Level, hall.IsStepFree, hall.Columns, hall.Rows,
                db.HallItems.Count(item => item.HallId == hall.Id && Tables.Contains(item.Type)),
                db.HallItems.Where(item => item.HallId == hall.Id && Tables.Contains(item.Type)).Sum(item => item.MaxSeats ?? 0)))
            .ToListAsync(cancellationToken);

    public async Task<HallDetail?> FindAsync(Guid venueId, Guid hallId, int itemLimit, CancellationToken cancellationToken)
    {
        var hall = await InVenue(venueId).AsNoTracking()
            .SingleOrDefaultAsync(hall => hall.Id == hallId, cancellationToken);
        if (hall is null)
            return null;

        var items = await db.HallItems.AsNoTracking()
            .Where(item => item.HallId == hallId)
            .OrderBy(item => item.Y).ThenBy(item => item.X)
            .Select(item => new HallLayoutItem(item.Id, item.Type, item.Label, item.X, item.Y, item.Width, item.Height, item.MaxSeats, item.IsSpecial))
            .ToListAsync(cancellationToken);
        return new HallDetail(hall.Id, hall.VenueOrganizationId, hall.Name, hall.Level, hall.IsStepFree, hall.Notes,
            hall.Columns, hall.Rows, hall.LayoutVersion, items, itemLimit);
    }

    public async Task<HallChange> CreateAsync(Hall hall, int hallLimit, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (!await db.LockVenueAsync(hall.VenueOrganizationId, cancellationToken))
            return HallChange.NotFound;
        if (await db.Halls.CountAsync(item => item.VenueOrganizationId == hall.VenueOrganizationId, cancellationToken) >= hallLimit)
            return HallChange.LimitReached;

        db.Halls.Add(hall);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return HallChange.Done;
    }

    public async Task<bool> UpdateDetailsAsync(Guid venueId, Guid hallId, HallDetails details, CancellationToken cancellationToken)
    {
        var hall = await InVenue(venueId).SingleOrDefaultAsync(hall => hall.Id == hallId, cancellationToken);
        if (hall is null)
            return false;

        details.ApplyTo(hall);
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<HallChange> SaveLayoutAsync(
        Guid venueId, Guid hallId, int expectedVersion, int columns, int rows, IReadOnlyList<HallLayoutItem> items,
        Guid actorId, DateTimeOffset now, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (!await db.LockHallAsync(hallId, cancellationToken))
            return HallChange.NotFound;

        var hall = await InVenue(venueId).SingleOrDefaultAsync(hall => hall.Id == hallId, cancellationToken);
        if (hall is null)
            return HallChange.NotFound;
        if (hall.LayoutVersion != expectedVersion)
            return HallChange.Changed;

        var existing = await db.HallItems.Where(item => item.HallId == hallId).ToDictionaryAsync(item => item.Id, cancellationToken);
        foreach (var item in items)
        {
            // An id the scheme does not have (e.g. of an item deleted meanwhile) starts a new item.
            var target = item.Id is { } id && existing.Remove(id, out var found) ? found : null;
            if (target is null)
            {
                target = new HallItem { HallId = hallId };
                db.HallItems.Add(target);
            }

            target.Type = item.Type;
            target.Label = item.Label;
            target.X = item.X;
            target.Y = item.Y;
            target.Width = item.Width;
            target.Height = item.Height;
            target.MaxSeats = item.MaxSeats;
            target.IsSpecial = item.IsSpecial;
        }

        foreach (var removed in existing.Values)
        {
            removed.DeletedAtUtc = now;
            removed.DeletedByUserId = actorId;
        }

        hall.Columns = columns;
        hall.Rows = rows;
        hall.LayoutVersion++;
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return HallChange.Done;
    }

    public async Task<bool> DeleteAsync(Guid venueId, Guid hallId, Guid actorId, DateTimeOffset now, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (!await db.LockHallAsync(hallId, cancellationToken) ||
            !await InVenue(venueId).AnyAsync(hall => hall.Id == hallId, cancellationToken))
            return false;

        await db.HallItems.Where(item => item.HallId == hallId)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(item => item.DeletedAtUtc, now)
                .SetProperty(item => item.DeletedByUserId, actorId), cancellationToken);
        await db.Halls.Where(hall => hall.Id == hallId)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(hall => hall.DeletedAtUtc, now)
                .SetProperty(hall => hall.DeletedByUserId, actorId), cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return true;
    }

    private static readonly HallItemType[] Tables = [HallItemType.RoundTable, HallItemType.SquareTable, HallItemType.LongTable];

    // Halls of an existing venue (the soft-delete filter hides deleted venues), so a hall of a deleted
    // venue, or of another venue, is not found.
    private IQueryable<Hall> InVenue(Guid venueId) =>
        db.Halls.Where(hall => hall.VenueOrganizationId == venueId && db.Venues.Any(venue => venue.Id == venueId));
}
