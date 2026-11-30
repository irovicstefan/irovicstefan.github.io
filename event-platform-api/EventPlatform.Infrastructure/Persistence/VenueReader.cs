using EventPlatform.Application.Features.Venues;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

internal sealed class VenueReader(EventPlatformDbContext db) : IVenueReader
{
    public async Task<IReadOnlyList<VenueSummary>> ListAsync(Guid userId, CancellationToken cancellationToken) =>
        await ForUser(userId).ToListAsync(cancellationToken);

    public Task<VenueSummary?> FindAsync(Guid userId, Guid venueId, CancellationToken cancellationToken) =>
        ForUser(userId, venueId).SingleOrDefaultAsync(cancellationToken);

    private IQueryable<VenueSummary> ForUser(Guid userId, Guid? venueId = null) =>
        from membership in db.VenueMemberships
        where membership.UserId == userId && membership.IsActive &&
            VenuePermissions.ReadRoles.Contains(membership.Role) &&
            (venueId == null || membership.VenueOrganizationId == venueId)
        join venue in db.Venues on membership.VenueOrganizationId equals venue.Id
        // A deactivated venue is closed for its members (plan 19.1); only the admin portal shows it.
        where venue.IsActive
        orderby venue.Name, venue.Id
        select new VenueSummary(venue.Id, venue.Name, venue.City, membership.Role);
}
