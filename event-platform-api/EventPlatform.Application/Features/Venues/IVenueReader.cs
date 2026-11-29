namespace EventPlatform.Application.Features.Venues;

public interface IVenueReader
{
    Task<IReadOnlyList<VenueSummary>> ListAsync(Guid userId, CancellationToken cancellationToken);
    Task<VenueSummary?> FindAsync(Guid userId, Guid venueId, CancellationToken cancellationToken);
}
