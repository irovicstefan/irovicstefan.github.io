using EventPlatform.Application.Features.Invitations;
using EventPlatform.Application.Features.Teams;
using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Venues;

// The team of a venue (plan 8.2 VEN-12, 19.1): owners and coordinators. Callers authorize first: the
// venue's owners manage it in the venue portal, the platform admin in the admin portal, where it may
// also add an existing account. Members and pending invitations share the venue's seats (TeamLimits),
// and the venue always keeps at least one active owner.
public sealed class VenueTeamService(IVenueTeamStore store, InvitationQuota quota, TeamLimits limits, TimeProvider time)
{
    public async Task<Result<Team<VenueRole>>> GetAsync(Guid venueId, CancellationToken cancellationToken) =>
        await store.FindAsync(venueId, limits.VenueMembers, time.GetUtcNow(), cancellationToken) is { } team
            ? Result<Team<VenueRole>>.Success(team)
            : Result<Team<VenueRole>>.Failure(AppErrors.NotFound);

    public async Task<Result<TeamInvitationLink<VenueRole>>> InviteAsync(
        Guid venueId, VenueRole role, Guid actorId, CancellationToken cancellationToken)
    {
        if (!Enum.IsDefined(role))
            return Result<TeamInvitationLink<VenueRole>>.Failure(AppErrors.InvalidRequest);
        if (!await quota.AllowsAsync(actorId, cancellationToken))
            return Result<TeamInvitationLink<VenueRole>>.Failure(AppErrors.InvitationDailyLimit);

        var now = time.GetUtcNow();
        var (token, invitation) = Invitation.ForVenue(venueId, role, actorId, now);
        var change = await store.AddInvitationAsync(invitation, limits.VenueMembers, now, cancellationToken);
        return change == TeamChange.Done
            ? Result<TeamInvitationLink<VenueRole>>.Success(new TeamInvitationLink<VenueRole>(invitation.Id, token, role, invitation.ExpiresAtUtc))
            : Result<TeamInvitationLink<VenueRole>>.Failure(ToError(change));
    }

    public async Task<Result<Team<VenueRole>>> RevokeInvitationAsync(Guid venueId, Guid invitationId, CancellationToken cancellationToken) =>
        await store.RevokeInvitationAsync(venueId, invitationId, time.GetUtcNow(), cancellationToken)
            ? await GetAsync(venueId, cancellationToken)
            : Result<Team<VenueRole>>.Failure(AppErrors.NotFound);

    public async Task<Result<Team<VenueRole>>> AddMemberAsync(Guid venueId, Guid userId, VenueRole role, CancellationToken cancellationToken)
    {
        if (userId == Guid.Empty || !Enum.IsDefined(role))
            return Result<Team<VenueRole>>.Failure(AppErrors.InvalidRequest);

        return await ApplyAsync(venueId,
            await store.AddMemberAsync(venueId, userId, role, limits.VenueMembers, time.GetUtcNow(), cancellationToken), cancellationToken);
    }

    public async Task<Result<Team<VenueRole>>> SetMemberRoleAsync(Guid venueId, Guid userId, VenueRole role, CancellationToken cancellationToken)
    {
        if (!Enum.IsDefined(role))
            return Result<Team<VenueRole>>.Failure(AppErrors.InvalidRequest);

        return await ApplyAsync(venueId, await store.SetMemberRoleAsync(venueId, userId, role, cancellationToken), cancellationToken);
    }

    public async Task<Result<Team<VenueRole>>> RemoveMemberAsync(Guid venueId, Guid userId, CancellationToken cancellationToken) =>
        await ApplyAsync(venueId, await store.RemoveMemberAsync(venueId, userId, cancellationToken), cancellationToken);

    private async Task<Result<Team<VenueRole>>> ApplyAsync(Guid venueId, TeamChange change, CancellationToken cancellationToken) =>
        change == TeamChange.Done ? await GetAsync(venueId, cancellationToken) : Result<Team<VenueRole>>.Failure(ToError(change));

    private static AppError ToError(TeamChange change) => change switch
    {
        TeamChange.NotFound => AppErrors.NotFound,
        TeamChange.LastOwner => AppErrors.VenueLastOwner,
        TeamChange.LimitReached => AppErrors.TeamLimitReached,
        TeamChange.AccountUnavailable => AppErrors.VenueMemberUnavailable,
        TeamChange.Unavailable => AppErrors.VenueUnavailable,
        _ => AppErrors.Unexpected
    };
}
