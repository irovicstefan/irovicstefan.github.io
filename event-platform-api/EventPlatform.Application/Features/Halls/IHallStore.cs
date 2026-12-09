namespace EventPlatform.Application.Features.Halls;

// Halls of one venue. Every call is scoped by the venue, so a hall of another venue, or of a deleted
// one, is not found; the list is null for a missing venue.
// Creating locks the venue row (the hall count), saving a scheme locks the hall row (its version).
public interface IHallStore
{
    Task<IReadOnlyList<HallSummary>?> ListAsync(Guid venueId, CancellationToken cancellationToken);
    Task<HallDetail?> FindAsync(Guid venueId, Guid hallId, int itemLimit, CancellationToken cancellationToken);
    Task<HallChange> CreateAsync(Hall hall, int hallLimit, CancellationToken cancellationToken);
    Task<bool> UpdateDetailsAsync(Guid venueId, Guid hallId, HallDetails details, CancellationToken cancellationToken);
    // Replaces the scheme: keeps items by id, adds new ones, soft-deletes the rest.
    Task<HallChange> SaveLayoutAsync(
        Guid venueId, Guid hallId, int expectedVersion, int columns, int rows, IReadOnlyList<HallLayoutItem> items,
        Guid actorId, DateTimeOffset now, CancellationToken cancellationToken);
    Task<bool> DeleteAsync(Guid venueId, Guid hallId, Guid actorId, DateTimeOffset now, CancellationToken cancellationToken);
}
