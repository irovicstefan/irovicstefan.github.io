namespace EventPlatform.Application.Features.Invitations;

// Where the account now works: the event or the venue of the invitation.
public sealed record AcceptedInvitation(Guid? EventId, Guid? VenueId);
