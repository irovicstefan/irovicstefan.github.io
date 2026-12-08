namespace EventPlatform.Application.Features.Venues;

// What the email to an account the platform admin added to a venue team names (plan 16.9): the venue,
// the role and who added it. It links to the venue portal; there is nothing to accept.
public sealed record VenueMemberNotice(Guid VenueId, string VenueName, string Email, VenueRole Role, string AddedByName);
