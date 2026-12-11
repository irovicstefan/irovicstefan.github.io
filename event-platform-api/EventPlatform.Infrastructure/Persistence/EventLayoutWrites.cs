using EventPlatform.Application.Features.Halls;
using EventPlatform.Application.Features.Seating;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

// Writes shared by creating an event draft and changing an event's layout.
internal static class EventLayoutWrites
{
    // Copies the hall's scheme into the event's layout; the caller holds the hall row lock (taken after
    // the event or venue lock), saves and commits. An item copied from the same hall item before keeps
    // its id and the event's choices (unused, name), so taking a changed scheme again does not undo
    // what the organizer decided; every other item is replaced.
    internal static async Task CopyHallAsync(
        this EventPlatformDbContext db, Guid eventId, Hall hall, Guid actorId, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var layout = await db.EventLayouts.SingleOrDefaultAsync(item => item.EventId == eventId, cancellationToken);
        if (layout is null)
        {
            layout = new EventLayout { EventId = eventId, CopiedAtUtc = now };
            db.EventLayouts.Add(layout);
        }
        else
        {
            layout.Version++;
            layout.CopiedAtUtc = now;
        }

        layout.HallId = hall.Id;
        layout.HallVersion = hall.LayoutVersion;
        layout.Columns = hall.Columns;
        layout.Rows = hall.Rows;

        var previous = await db.EventLayoutItems.Where(item => item.EventId == eventId).ToListAsync(cancellationToken);
        var bySource = previous.Where(item => item.SourceItemId != null).ToDictionary(item => item.SourceItemId!.Value);
        var sources = await db.HallItems.AsNoTracking().Where(item => item.HallId == hall.Id).ToListAsync(cancellationToken);
        foreach (var source in sources)
        {
            if (!bySource.Remove(source.Id, out var target))
            {
                target = new EventLayoutItem { EventId = eventId, SourceItemId = source.Id };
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
}
