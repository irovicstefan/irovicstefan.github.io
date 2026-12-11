using EventPlatform.Application.Features.Halls;

namespace EventPlatform.Application.Features.Seating;

// Layouts of events of partner venues. `venueId` limits every call to the events of one venue; null
// (the platform admin, or the organizer authorized by the event membership) allows every venue event.
// Writes lock the event row first, like every other event write, then the hall row when they copy it.
public interface IEventLayoutStore
{
    // Null when the event is not found or has no layout yet.
    Task<EventLayoutDetail?> FindAsync(Guid eventId, Guid? venueId, int itemLimit, CancellationToken cancellationToken);
    // Copies the scheme of a hall of the event's venue into the event's layout (the first copy, or again).
    // `expectedVersion` is the layout version the caller saw, null when it saw no layout.
    Task<EventLayoutChange> CopyHallAsync(
        Guid eventId, Guid? venueId, Guid hallId, int? expectedVersion, Guid actorId, DateTimeOffset now,
        CancellationToken cancellationToken);
    // Replaces the scheme: keeps items by id (with the event's choices), adds new ones, soft-deletes the rest.
    Task<EventLayoutChange> SaveAsync(
        Guid eventId, Guid? venueId, int expectedVersion, int columns, int rows, IReadOnlyList<HallLayoutItem> items,
        Guid actorId, DateTimeOffset now, CancellationToken cancellationToken);
    // False when the event or the table (not a landmark) is not found.
    Task<bool> SetTableUnusedAsync(Guid eventId, Guid? venueId, Guid tableId, bool isUnused, CancellationToken cancellationToken);
    Task<bool> SetTableNameAsync(Guid eventId, Guid tableId, string? name, CancellationToken cancellationToken);
}
