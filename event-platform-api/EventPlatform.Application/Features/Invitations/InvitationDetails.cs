namespace EventPlatform.Application.Features.Invitations;

// An invitation with what its page and its email name: the event (with its venue) or the venue, and
// who created it. Names of a deleted event or venue are still set; deleting revokes the invitation.
public sealed record InvitationDetails(
    Invitation Invitation,
    string? EventName,
    DateOnly? EventDate,
    string? VenueName,
    string CreatedByName);
