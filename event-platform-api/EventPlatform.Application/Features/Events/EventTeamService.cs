using System.Globalization;
using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Invitations;
using EventPlatform.Application.Features.Teams;
using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Events;

// Collaborators of an event (plan 8.3 EVT-03, 16.9, 19.1). Callers authorize first: only the event's
// owners manage its members. An owner invites another owner, an editor or a viewer by email, with a
// single-use link; members and pending invitations share the event's seats (TeamLimits), and the event
// always keeps at least one active owner.
public sealed class EventTeamService(
    IEventTeamStore store, InvitationQuota quota, InvitationSender sender, TeamLimits limits, TimeProvider time)
{
    public async Task<Result<Team<EventRole>>> GetAsync(Guid eventId, CancellationToken cancellationToken) =>
        await store.FindAsync(eventId, limits.EventMembers, time.GetUtcNow(), cancellationToken) is { } team
            ? Result<Team<EventRole>>.Success(team)
            : Result<Team<EventRole>>.Failure(AppErrors.NotFound);

    // Replaces a pending invitation to the same address, so sending again renews the link and its
    // expiry without taking another seat.
    public async Task<Result<TeamInvitationLink<EventRole>>> InviteAsync(
        Guid eventId, string? email, EventRole role, Guid actorId, CultureInfo culture, CancellationToken cancellationToken)
    {
        if (EmailAddresses.TryNormalize(email) is not { } address || !Enum.IsDefined(role))
            return Result<TeamInvitationLink<EventRole>>.Failure(AppErrors.InvalidRequest);
        if (!await quota.AllowsAsync(actorId, cancellationToken))
            return Result<TeamInvitationLink<EventRole>>.Failure(AppErrors.InvitationDailyLimit);

        var now = time.GetUtcNow();
        var (token, invitation) = Invitation.ForEvent(eventId, role, address, actorId, now);
        var change = await store.AddInvitationAsync(invitation, limits.EventMembers, now, cancellationToken);
        if (change != TeamChange.Done)
            return Result<TeamInvitationLink<EventRole>>.Failure(ToError(change));

        var emailSent = await sender.SendAsync(invitation, token, culture, cancellationToken);
        return Result<TeamInvitationLink<EventRole>>.Success(
            new TeamInvitationLink<EventRole>(invitation.Id, address, token, role, invitation.ExpiresAtUtc, emailSent));
    }

    public async Task<Result<Team<EventRole>>> RevokeInvitationAsync(Guid eventId, Guid invitationId, CancellationToken cancellationToken) =>
        await store.RevokeInvitationAsync(eventId, invitationId, time.GetUtcNow(), cancellationToken)
            ? await GetAsync(eventId, cancellationToken)
            : Result<Team<EventRole>>.Failure(AppErrors.NotFound);

    public async Task<Result<Team<EventRole>>> SetMemberRoleAsync(
        Guid eventId, Guid userId, EventRole role, CancellationToken cancellationToken)
    {
        if (!Enum.IsDefined(role))
            return Result<Team<EventRole>>.Failure(AppErrors.InvalidRequest);

        return await ApplyAsync(eventId, await store.SetMemberRoleAsync(eventId, userId, role, cancellationToken), cancellationToken);
    }

    public async Task<Result<Team<EventRole>>> RemoveMemberAsync(Guid eventId, Guid userId, CancellationToken cancellationToken) =>
        await ApplyAsync(eventId, await store.RemoveMemberAsync(eventId, userId, cancellationToken), cancellationToken);

    private async Task<Result<Team<EventRole>>> ApplyAsync(Guid eventId, TeamChange change, CancellationToken cancellationToken) =>
        change == TeamChange.Done ? await GetAsync(eventId, cancellationToken) : Result<Team<EventRole>>.Failure(ToError(change));

    private static AppError ToError(TeamChange change) => change switch
    {
        TeamChange.NotFound => AppErrors.NotFound,
        TeamChange.LastOwner => AppErrors.EventLastOwner,
        TeamChange.LimitReached => AppErrors.TeamLimitReached,
        TeamChange.AlreadyMember => AppErrors.TeamMemberExists,
        _ => AppErrors.Unexpected
    };
}
