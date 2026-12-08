using EventPlatform.Application.Features.Teams;

namespace EventPlatform.Application.Features.Venues;

// The platform admin adds someone to a venue team by email (plan 16.9). An existing account joins at
// once and gets a notice (`Member`); any other address gets an invitation (`Invitation`, the only
// response with its token). Exactly one of them is set. `EmailSent` tells whether that email went out;
// either way the change is saved.
public sealed record VenueTeamAddition(TeamMember<VenueRole>? Member, TeamInvitationLink<VenueRole>? Invitation, bool EmailSent);
