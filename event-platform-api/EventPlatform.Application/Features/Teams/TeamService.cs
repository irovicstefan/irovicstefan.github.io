using System.Globalization;
using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Invitations;
using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Teams;

// The rules every team shares (plan 16.9, 19.1), for the event and venue teams. Callers authorize
// first. Members are invited by email with a single-use link; members and pending invitations share the
// team's seats (TeamLimits); a team with an owner always keeps an active one; nobody changes their own
// role (another owner does), while leaving the team is allowed as long as another owner remains.
public abstract class TeamService<TRole>(
    ITeamStore<TRole> store, InvitationQuota quota, InvitationSender sender, TimeProvider time) where TRole : struct, Enum
{
    protected TimeProvider Time => time;
    protected abstract int MemberLimit { get; }
    // The team-specific error of TeamChange.LastOwner and TeamChange.Unavailable.
    protected abstract AppError LastOwnerError { get; }
    protected virtual AppError UnavailableError => AppErrors.NotFound;

    protected abstract (string Token, Invitation Invitation) CreateInvitation(
        Guid teamId, TRole role, string email, Guid actorId, DateTimeOffset now);

    public async Task<Result<Team<TRole>>> GetAsync(Guid teamId, CancellationToken cancellationToken) =>
        await store.FindAsync(teamId, MemberLimit, time.GetUtcNow(), cancellationToken) is { } team
            ? Result<Team<TRole>>.Success(team)
            : Result<Team<TRole>>.Failure(AppErrors.NotFound);

    // Replaces a pending invitation to the same address, so sending again renews the link and its
    // expiry without taking another seat.
    public async Task<Result<TeamInvitationLink<TRole>>> InviteAsync(
        Guid teamId, string? email, TRole role, Guid actorId, CultureInfo culture, CancellationToken cancellationToken)
    {
        if (EmailAddresses.TryNormalize(email) is not { } address || !Enum.IsDefined(role))
            return Result<TeamInvitationLink<TRole>>.Failure(AppErrors.InvalidRequest);
        if (!await quota.AllowsAsync(actorId, cancellationToken))
            return Result<TeamInvitationLink<TRole>>.Failure(AppErrors.InvitationDailyLimit);

        var now = time.GetUtcNow();
        var (token, invitation) = CreateInvitation(teamId, role, address, actorId, now);
        var change = await store.AddInvitationAsync(invitation, MemberLimit, now, cancellationToken);
        if (change != TeamChange.Done)
            return Result<TeamInvitationLink<TRole>>.Failure(ToError(change));

        var emailSent = await sender.SendAsync(invitation, token, culture, cancellationToken);
        return Result<TeamInvitationLink<TRole>>.Success(
            new TeamInvitationLink<TRole>(invitation.Id, address, token, role, invitation.ExpiresAtUtc, emailSent));
    }

    public async Task<Result<Team<TRole>>> RevokeInvitationAsync(Guid teamId, Guid invitationId, CancellationToken cancellationToken) =>
        await store.RevokeInvitationAsync(teamId, invitationId, time.GetUtcNow(), cancellationToken)
            ? await GetAsync(teamId, cancellationToken)
            : Result<Team<TRole>>.Failure(AppErrors.NotFound);

    public async Task<Result<Team<TRole>>> SetMemberRoleAsync(
        Guid teamId, Guid userId, TRole role, Guid actorId, CancellationToken cancellationToken)
    {
        if (!Enum.IsDefined(role))
            return Result<Team<TRole>>.Failure(AppErrors.InvalidRequest);
        if (userId == actorId)
            return Result<Team<TRole>>.Failure(AppErrors.TeamOwnRole);

        return await ApplyAsync(teamId, await store.SetMemberRoleAsync(teamId, userId, role, cancellationToken), cancellationToken);
    }

    public async Task<Result<Team<TRole>>> RemoveMemberAsync(Guid teamId, Guid userId, CancellationToken cancellationToken) =>
        await ApplyAsync(teamId, await store.RemoveMemberAsync(teamId, userId, cancellationToken), cancellationToken);

    // The account leaves the team itself (plan 16.9): any member may, as long as another active owner
    // remains. Nothing of the team is returned, since the account no longer sees it.
    public async Task<Result> LeaveAsync(Guid teamId, Guid actorId, CancellationToken cancellationToken)
    {
        var change = await store.RemoveMemberAsync(teamId, actorId, cancellationToken);
        return change == TeamChange.Done ? Result.Success() : Result.Failure(ToError(change));
    }

    protected AppError ToError(TeamChange change) => change switch
    {
        TeamChange.NotFound => AppErrors.NotFound,
        TeamChange.LastOwner => LastOwnerError,
        TeamChange.LimitReached => AppErrors.TeamLimitReached,
        TeamChange.AccountUnavailable => AppErrors.VenueMemberUnavailable,
        TeamChange.Unavailable => UnavailableError,
        TeamChange.AlreadyMember => AppErrors.TeamMemberExists,
        _ => AppErrors.Unexpected
    };

    private async Task<Result<Team<TRole>>> ApplyAsync(Guid teamId, TeamChange change, CancellationToken cancellationToken) =>
        change == TeamChange.Done ? await GetAsync(teamId, cancellationToken) : Result<Team<TRole>>.Failure(ToError(change));
}
