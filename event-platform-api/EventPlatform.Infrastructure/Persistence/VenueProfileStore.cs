using EventPlatform.Application.Features.Venues;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

internal sealed class VenueProfileStore(EventPlatformDbContext db) : IVenueProfileStore
{
    public Task<VenueProfile?> FindAsync(Guid venueId, CancellationToken cancellationToken) =>
        Profiles(db.Venues.Where(venue => venue.Id == venueId)).SingleOrDefaultAsync(cancellationToken);

    // Also a deactivated venue: organizers keep their events (plan 6.2) and still need the address.
    public Task<VenueProfile?> FindForEventAsync(Guid eventId, CancellationToken cancellationToken) =>
        Profiles(db.Venues.Where(venue => db.Events.Any(item => item.Id == eventId && item.VenueOrganizationId == venue.Id)))
            .SingleOrDefaultAsync(cancellationToken);

    public async Task<bool> UpdateAsync(Guid venueId, VenueProfileDetails details, CancellationToken cancellationToken)
    {
        var venue = await db.Venues.SingleOrDefaultAsync(venue => venue.Id == venueId, cancellationToken);
        if (venue is null)
            return false;

        details.ApplyTo(venue);
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }

    private static IQueryable<VenueProfile> Profiles(IQueryable<VenueOrganization> venues) =>
        venues.AsNoTracking().Select(venue => new VenueProfile(
            venue.Id, venue.Name, venue.City, venue.Address, venue.Phone, venue.Email, venue.Description, venue.ArrivalInfo));
}
