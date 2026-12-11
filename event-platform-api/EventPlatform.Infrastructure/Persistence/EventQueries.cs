using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Halls;
using EventPlatform.Infrastructure.Persistence.Configurations;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

internal static class EventQueries
{
    // Events of partner venues: of one venue, or of every venue when `venueId` is null (the platform
    // admin, or the organizer already authorized by the event membership).
    internal static IQueryable<Event> OfVenue(this IQueryable<Event> events, Guid? venueId) =>
        events.Where(item => item.VenueOrganizationId != null && (venueId == null || item.VenueOrganizationId == venueId));

    // Halls including deleted ones: an event's layout keeps naming the hall it was copied from. Use it
    // only in a query of its own: ignoring the soft-delete filter applies to every table of the query,
    // so deleted events and items would show up as well.
    internal static IQueryable<Hall> HallsWithDeleted(this EventPlatformDbContext db) =>
        db.Halls.IgnoreQueryFilters([SoftDeleteConfiguration.Filter]);
}
