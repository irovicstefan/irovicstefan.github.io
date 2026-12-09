using EventPlatform.Application.Features.Invitations;
using EventPlatform.Application.Features.Teams;
using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Events;

// Collaborators of an event (plan 8.3 EVT-03, 16.9, 19.1): only the event's owners manage them. An owner
// invites another owner, an editor or a viewer by email; the shared rules are in TeamService.
public sealed class EventTeamService(
    IEventTeamStore store, InvitationQuota quota, InvitationSender sender, TeamLimits limits, TimeProvider time)
    : TeamService<EventRole>(store, quota, sender, time)
{
    protected override int MemberLimit => limits.EventMembers;
    protected override AppError LastOwnerError => AppErrors.EventLastOwner;

    protected override (string Token, Invitation Invitation) CreateInvitation(
        Guid teamId, EventRole role, string email, Guid actorId, DateTimeOffset now) =>
        Invitation.ForEventTeam(teamId, role, email, actorId, now);
}
