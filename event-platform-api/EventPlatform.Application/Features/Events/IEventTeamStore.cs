using EventPlatform.Application.Features.Invitations;
using EventPlatform.Application.Features.Teams;

namespace EventPlatform.Application.Features.Events;

// Members and collaborator invitations of one event. Writes lock the event row first, like accepting
// an invitation, so membership changes and seat counts serialize with it.
public interface IEventTeamStore
{
    // Null when the event does not exist or is deleted.
    Task<Team<EventRole>?> FindAsync(Guid eventId, int memberLimit, DateTimeOffset now, CancellationToken cancellationToken);
    // NotFound when the event is gone; LimitReached when members and pending invitations fill `memberLimit`.
    Task<TeamChange> AddInvitationAsync(Invitation invitation, int memberLimit, DateTimeOffset now, CancellationToken cancellationToken);
    // False when the event has no such invitation. One accepted meanwhile stays accepted.
    Task<bool> RevokeInvitationAsync(Guid eventId, Guid invitationId, DateTimeOffset now, CancellationToken cancellationToken);
    // Changes of an active member; none removes the event's last active owner.
    Task<TeamChange> SetMemberRoleAsync(Guid eventId, Guid userId, EventRole role, CancellationToken cancellationToken);
    Task<TeamChange> RemoveMemberAsync(Guid eventId, Guid userId, CancellationToken cancellationToken);
}
