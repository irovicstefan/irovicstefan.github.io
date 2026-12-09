namespace EventPlatform.Application.Features.Invitations;

public enum InvitationKind
{
    // From the venue or the admin: makes the organizer the owner of an event without one (plan 7.1).
    EventHandover,
    // From an event's owners: a collaborator (plan 8.3 EVT-03).
    EventTeam,
    // Into a venue team, from its owners or the admin (plan 8.2 VEN-12).
    VenueTeam
}
