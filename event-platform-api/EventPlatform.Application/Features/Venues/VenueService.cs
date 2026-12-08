using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Venues;

// The venue portal for the venue's team: its memberships and the venue profile (plan 8.2 VEN-01).
// Callers authorize first: the team reads the profile, owners change it.
public sealed class VenueService(IVenueReader reader, IVenueProfileStore profiles)
{
    public Task<IReadOnlyList<VenueSummary>> ListAsync(Guid userId, CancellationToken cancellationToken) =>
        reader.ListAsync(userId, cancellationToken);

    public async Task<Result<VenueSummary>> GetAsync(Guid userId, Guid venueId, CancellationToken cancellationToken)
    {
        var venue = await reader.FindAsync(userId, venueId, cancellationToken);
        return venue is null ? Result<VenueSummary>.Failure(AppErrors.NotFound) : Result<VenueSummary>.Success(venue);
    }

    public async Task<Result<VenueProfile>> GetProfileAsync(Guid venueId, CancellationToken cancellationToken) =>
        await profiles.FindAsync(venueId, cancellationToken) is { } profile
            ? Result<VenueProfile>.Success(profile)
            : Result<VenueProfile>.Failure(AppErrors.NotFound);

    // The venue of an event, for its members (the organizer sees where the event takes place).
    public async Task<Result<VenueProfile>> GetEventVenueAsync(Guid eventId, CancellationToken cancellationToken) =>
        await profiles.FindForEventAsync(eventId, cancellationToken) is { } profile
            ? Result<VenueProfile>.Success(profile)
            : Result<VenueProfile>.Failure(AppErrors.NotFound);

    public async Task<Result<VenueProfile>> UpdateProfileAsync(
        Guid venueId, string? address, string? phone, string? email, string? description, string? arrivalInfo,
        CancellationToken cancellationToken)
    {
        if (VenueProfileDetails.TryNormalize(address, phone, email, description, arrivalInfo) is not { } details)
            return Result<VenueProfile>.Failure(AppErrors.InvalidRequest);

        return await profiles.UpdateAsync(venueId, details, cancellationToken)
            ? await GetProfileAsync(venueId, cancellationToken)
            : Result<VenueProfile>.Failure(AppErrors.NotFound);
    }
}
