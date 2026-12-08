namespace EventPlatform.Application.Features.Teams;

// Outcome of an atomic team write; the event and venue services map it to their errors.
public enum TeamChange
{
    Done,
    NotFound,
    // The change would leave the team without an active owner.
    LastOwner,
    // Every seat is taken by a member or a pending invitation.
    LimitReached,
    // The account to add does not exist or is deactivated.
    AccountUnavailable,
    // The venue is deactivated, so it takes no new invitations.
    Unavailable,
    // The invited address belongs to an active member already.
    AlreadyMember
}
