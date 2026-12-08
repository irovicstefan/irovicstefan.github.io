using EventPlatform.Application.Features.Invitations;
using EventPlatform.Application.Features.Teams;

namespace EventPlatform.Application.Features.Venues;

// Members and invitations of one venue team. Writes lock the venue row first, like accepting a venue
// invitation, so membership changes and seat counts serialize with it.
public interface IVenueTeamStore
{
    // Null when the venue does not exist or is deleted; a deactivated venue still has its team.
    Task<Team<VenueRole>?> FindAsync(Guid venueId, int memberLimit, DateTimeOffset now, CancellationToken cancellationToken);
    // Unavailable for a deactivated venue; LimitReached when members and pending invitations fill `memberLimit`.
    Task<TeamChange> AddInvitationAsync(Invitation invitation, int memberLimit, DateTimeOffset now, CancellationToken cancellationToken);
    // False when the venue has no such invitation. One accepted meanwhile stays accepted.
    Task<bool> RevokeInvitationAsync(Guid venueId, Guid invitationId, DateTimeOffset now, CancellationToken cancellationToken);
    // Adds an existing account at once (platform admin); a pending invitation to its address is replaced,
    // so its seat passes to the member. AccountUnavailable for a deactivated account, AlreadyMember for
    // an active member; LimitReached as for invitations.
    Task<TeamChange> AddMemberAsync(Guid venueId, Guid userId, VenueRole role, int memberLimit, DateTimeOffset now, CancellationToken cancellationToken);
    // Changes of an active member; none removes the venue's last active owner.
    Task<TeamChange> SetMemberRoleAsync(Guid venueId, Guid userId, VenueRole role, CancellationToken cancellationToken);
    Task<TeamChange> RemoveMemberAsync(Guid venueId, Guid userId, CancellationToken cancellationToken);
    // The notice for an active member added by `actorId`; null when there is no such membership.
    Task<VenueMemberNotice?> FindNoticeAsync(Guid venueId, Guid userId, Guid actorId, CancellationToken cancellationToken);
}
