using EventPlatform.Application.Features.Halls;

namespace EventPlatform.Application.Features.Seating;

// The halls (layouts) of events of partner venues. `venueId` limits every call to the events of one
// venue; null (the platform admin, or the organizer authorized by the event membership) allows every
// venue event. Writes lock the event row first, like every other event write, then the hall row when
// they copy it. NotFound also covers a layout or table of another event. Seated guests (Guest.TableId,
// written under the same lock) keep their tables: a layout with guests is not copied again or removed
// (LayoutHasGuests), a table with guests is not removed, turned into a landmark, marked unused or given
// fewer seats than its guests take (TableHasGuests). Moving it is always allowed (plan 8.5).
public interface IEventLayoutStore
{
    // Null when the event is not found.
    Task<EventLayouts?> FindAsync(Guid eventId, Guid? venueId, int itemLimit, CancellationToken cancellationToken);
    // Gives the event a hall of its venue, as a copy of the hall's scheme; Changed when the event has it already.
    Task<EventLayoutChange> AddHallAsync(
        Guid eventId, Guid? venueId, Guid hallId, Guid actorId, DateTimeOffset now, CancellationToken cancellationToken);
    // Copies the scheme of the layout's hall again, keeping the event's choices of the tables that stay.
    // `expectedVersion` is the layout version the caller saw.
    Task<EventLayoutChange> RetakeAsync(
        Guid eventId, Guid? venueId, Guid layoutId, int expectedVersion, Guid actorId, DateTimeOffset now,
        CancellationToken cancellationToken);
    // Replaces the scheme: keeps items by id (with the event's choices), adds new ones, soft-deletes the rest.
    Task<EventLayoutChange> SaveAsync(
        Guid eventId, Guid? venueId, Guid layoutId, int expectedVersion, int columns, int rows, IReadOnlyList<HallLayoutItem> items,
        Guid actorId, DateTimeOffset now, CancellationToken cancellationToken);
    // Removes the hall from the event: soft-deletes the layout with its items.
    Task<EventLayoutChange> RemoveAsync(
        Guid eventId, Guid? venueId, Guid layoutId, Guid actorId, DateTimeOffset now, CancellationToken cancellationToken);
    // NotFound when the event or the table (not a landmark) is not found.
    Task<EventLayoutChange> SetTableUnusedAsync(
        Guid eventId, Guid? venueId, Guid tableId, bool isUnused, CancellationToken cancellationToken);
    Task<bool> SetTableNameAsync(Guid eventId, Guid tableId, string? name, CancellationToken cancellationToken);
}
