using EventPlatform.Application.Features.Venues;

namespace EventPlatform.Application.Features.Admin;

// An active venue membership; the account itself may be deactivated.
public sealed record AdminVenueMember(Guid UserId, string DisplayName, string Email, VenueRole Role, bool AccountIsActive);
