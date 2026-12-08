namespace EventPlatform.Application.Features.Invitations;

// An invitation with what its page and its email name: the event (with its venue) or the venue, and
// who created it. Names of a deleted event or venue are still set; deleting revokes the invitation.
// `IsHandover` marks the invitation that hands an event without an owner over to its organizer (from
// its venue or the platform admin); every other invitation comes from a team (collaborators, venue team).
public sealed record InvitationDetails(
    Invitation Invitation,
    string? EventName,
    DateOnly? EventDate,
    string? VenueName,
    string CreatedByName,
    bool IsHandover);
