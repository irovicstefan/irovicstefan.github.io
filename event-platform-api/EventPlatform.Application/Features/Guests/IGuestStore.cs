namespace EventPlatform.Application.Features.Guests;

// Guests of one event. Reads are scoped like the event's other data: `venueId` limits them to an event of
// that venue (the venue's routes), null to any event (the event's own and the admin routes, which authorize
// first); the list is null for a missing or deleted event. Writes lock the event row, so the guest count
// cannot pass the limit and a table cannot change while guests are seated at it (IEventLayoutStore takes the
// same lock); guests of another event, and deleted ones, are not found (bulk changes skip them).
public interface IGuestStore
{
    Task<IReadOnlyList<Guest>?> ListAsync(Guid eventId, Guid? venueId, CancellationToken cancellationToken);
    Task<GuestChange> CreateAsync(Guest guest, int guestLimit, CancellationToken cancellationToken);
    Task<GuestChange> UpdateAsync(Guid eventId, Guid guestId, GuestDetails details, CancellationToken cancellationToken);
    Task<GuestChange> SetStatusAsync(
        Guid eventId, IReadOnlyCollection<Guid> guestIds, GuestStatus status, CancellationToken cancellationToken);
    Task<GuestChange> SetMealAsync(
        Guid eventId, IReadOnlyCollection<Guid> guestIds, bool needsMeal, GuestMeal meal, CancellationToken cancellationToken);
    // NotFound also covers a table that is not a table of one of the event's halls.
    Task<GuestChange> SetTableAsync(
        Guid eventId, IReadOnlyCollection<Guid> guestIds, Guid? tableId, CancellationToken cancellationToken);
    Task<GuestChange> DeleteAsync(
        Guid eventId, IReadOnlyCollection<Guid> guestIds, Guid actorId, DateTimeOffset now, CancellationToken cancellationToken);
}
