using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Venues;

public sealed class VenueService(IVenueReader reader)
{
    public Task<IReadOnlyList<VenueSummary>> ListAsync(Guid userId, CancellationToken cancellationToken) =>
        reader.ListAsync(userId, cancellationToken);

    public async Task<Result<VenueSummary>> GetAsync(Guid userId, Guid venueId, CancellationToken cancellationToken)
    {
        var venue = await reader.FindAsync(userId, venueId, cancellationToken);
        return venue is null ? Result<VenueSummary>.Failure(AppErrors.NotFound) : Result<VenueSummary>.Success(venue);
    }
}
