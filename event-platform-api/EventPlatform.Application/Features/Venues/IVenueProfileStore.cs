namespace EventPlatform.Application.Features.Venues;

public interface IVenueProfileStore
{
    // Null when the venue does not exist or is deleted.
    Task<VenueProfile?> FindAsync(Guid venueId, CancellationToken cancellationToken);
    // The venue of an event; null when the event has none, or is gone.
    Task<VenueProfile?> FindForEventAsync(Guid eventId, CancellationToken cancellationToken);
    // False when the venue does not exist or is deleted.
    Task<bool> UpdateAsync(Guid venueId, VenueProfileDetails details, CancellationToken cancellationToken);
}
