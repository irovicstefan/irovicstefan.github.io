using EventPlatform.Application.Features.Invitations;

namespace EventPlatform.Application.Features.Teams;

// Members and invitations of one team, an event's or a venue's (`teamId` is the event or venue id).
// Writes lock the event or venue row first, like accepting an invitation, so membership changes and
// seat counts serialize with it.
public interface ITeamStore<TRole> where TRole : struct, Enum
{
    // Null when the event or venue does not exist or is deleted.
    Task<Team<TRole>?> FindAsync(Guid teamId, int memberLimit, DateTimeOffset now, CancellationToken cancellationToken);
    // NotFound when the event or venue is gone, Unavailable when it takes no new members, AlreadyMember
    // for the address of an active member, LimitReached when members and pending invitations fill
    // `memberLimit`. A pending invitation to the same address is replaced, so its seat passes on.
    Task<TeamChange> AddInvitationAsync(Invitation invitation, int memberLimit, DateTimeOffset now, CancellationToken cancellationToken);
    // False when the team has no such invitation. One accepted meanwhile stays accepted.
    Task<bool> RevokeInvitationAsync(Guid teamId, Guid invitationId, DateTimeOffset now, CancellationToken cancellationToken);
    // Changes of an active member; none removes the team's last active owner.
    Task<TeamChange> SetMemberRoleAsync(Guid teamId, Guid userId, TRole role, CancellationToken cancellationToken);
    Task<TeamChange> RemoveMemberAsync(Guid teamId, Guid userId, CancellationToken cancellationToken);
}
