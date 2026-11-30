using EventPlatform.Application.Features.Venues;

namespace EventPlatform.Application.Features.Admin;

// An active venue membership of an account, with the venue's own status.
public sealed record AdminUserVenue(Guid Id, string Name, string City, VenueRole Role, bool VenueIsActive);
