using EventPlatform.Application.Features.Halls;
using EventPlatform.Application.Features.Seating;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

// Writes shared by creating an event draft and changing an event's halls.
internal static class EventLayoutWrites
{
    // Gives the event a new copy of the hall's scheme; the caller holds the event (or venue) lock and the
    // hall row lock, checks that the event does not have the hall yet, saves and commits.
    internal static async Task AddLayoutAsync(
        this EventPlatformDbContext db, Guid eventId, Hall hall, Guid actorId, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var layout = new EventLayout { EventId = eventId, HallId = hall.Id, CopiedAtUtc = now };
        db.EventLayouts.Add(layout);
        await db.CopyHallAsync(layout, hall, actorId, now, cancellationToken);
    }

    // Copies the hall's scheme into the (tracked) layout; the caller holds the hall row lock (taken after
    // the event or venue lock), saves and commits. An item copied from the same hall item before keeps
    // its id and the event's choices (unused, name), so taking a changed scheme again does not undo what
    // the organizer decided; every other item is replaced.
    internal static async Task CopyHallAsync(
        this EventPlatformDbContext db, EventLayout layout, Hall hall, Guid actorId, DateTimeOffset now, CancellationToken cancellationToken)
    {
        layout.HallVersion = hall.LayoutVersion;
        layout.Columns = hall.Columns;
        layout.Rows = hall.Rows;
        layout.CopiedAtUtc = now;

        var previous = await db.EventLayoutItems.Where(item => item.EventLayoutId == layout.Id).ToListAsync(cancellationToken);
        var bySource = previous.Where(item => item.SourceItemId != null).ToDictionary(item => item.SourceItemId!.Value);
        var sources = await db.HallItems.AsNoTracking().Where(item => item.HallId == hall.Id).ToListAsync(cancellationToken);
        foreach (var source in sources)
        {
            if (!bySource.Remove(source.Id, out var target))
            {
                target = new EventLayoutItem { EventLayoutId = layout.Id, SourceItemId = source.Id };
                db.EventLayoutItems.Add(target);
            }

            target.Type = source.Type;
            target.Label = source.Label;
            target.X = source.X;
            target.Y = source.Y;
            target.Width = source.Width;
            target.Height = source.Height;
            target.MaxSeats = source.MaxSeats;
            target.IsSpecial = source.IsSpecial;
            if (!source.Type.IsTable())
            {
                target.Name = null;
                target.IsUnused = false;
            }
        }

        var kept = sources.Select(source => source.Id).ToHashSet();
        foreach (var removed in previous.Where(item => item.SourceItemId is not { } sourceId || !kept.Contains(sourceId)))
        {
            removed.DeletedAtUtc = now;
            removed.DeletedByUserId = actorId;
        }
    }

    // The halls of the event's venue, locked in id order, so two writes that lock several halls cannot
    // deadlock; empty when one of them is not a hall of the venue (or deleted). The caller holds the
    // event or venue lock.
    internal static async Task<IReadOnlyList<Hall>> LockVenueHallsAsync(
        this EventPlatformDbContext db, Guid venueId, IEnumerable<Guid> hallIds, CancellationToken cancellationToken)
    {
        var halls = new List<Hall>();
        foreach (var hallId in hallIds.Order())
        {
            var hall = await db.LockHallAsync(hallId, cancellationToken)
                ? await db.Halls.AsNoTracking().SingleOrDefaultAsync(hall => hall.Id == hallId && hall.VenueOrganizationId == venueId, cancellationToken)
                : null;
            if (hall is null)
                return [];
            halls.Add(hall);
        }

        return halls;
    }
}
