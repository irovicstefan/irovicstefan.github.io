using System.Globalization;
using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Invitations;
using EventPlatform.Application.Features.Teams;
using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Venues;

// The team of a venue (plan 8.2 VEN-12, 16.9, 19.1): owners and coordinators, invited by email. Callers
// authorize first: the venue's owners manage it in the venue portal, the platform admin in the admin
// portal, where an existing account joins at once instead (AddAsync). Members and pending invitations
// share the venue's seats (TeamLimits). Once it has one, the venue always keeps an active owner; a new
// venue has none until its owner accepts the invitation.
public sealed class VenueTeamService(
    IVenueTeamStore store,
    IAccountStore accounts,
    InvitationQuota quota,
    InvitationSender sender,
    VenueMemberNotifier notifier,
    TeamLimits limits,
    TimeProvider time)
{
    public async Task<Result<Team<VenueRole>>> GetAsync(Guid venueId, CancellationToken cancellationToken) =>
        await store.FindAsync(venueId, limits.VenueMembers, time.GetUtcNow(), cancellationToken) is { } team
            ? Result<Team<VenueRole>>.Success(team)
            : Result<Team<VenueRole>>.Failure(AppErrors.NotFound);

    // Replaces a pending invitation to the same address, so sending again renews the link and its
    // expiry without taking another seat.
    public async Task<Result<TeamInvitationLink<VenueRole>>> InviteAsync(
        Guid venueId, string? email, VenueRole role, Guid actorId, CultureInfo culture, CancellationToken cancellationToken)
    {
        if (EmailAddresses.TryNormalize(email) is not { } address || !Enum.IsDefined(role))
            return Result<TeamInvitationLink<VenueRole>>.Failure(AppErrors.InvalidRequest);
        if (!await quota.AllowsAsync(actorId, cancellationToken))
            return Result<TeamInvitationLink<VenueRole>>.Failure(AppErrors.InvitationDailyLimit);

        var now = time.GetUtcNow();
        var (token, invitation) = Invitation.ForVenue(venueId, role, address, actorId, now);
        var change = await store.AddInvitationAsync(invitation, limits.VenueMembers, now, cancellationToken);
        if (change != TeamChange.Done)
            return Result<TeamInvitationLink<VenueRole>>.Failure(ToError(change));

        var emailSent = await sender.SendAsync(invitation, token, culture, cancellationToken);
        return Result<TeamInvitationLink<VenueRole>>.Success(
            new TeamInvitationLink<VenueRole>(invitation.Id, address, token, role, invitation.ExpiresAtUtc, emailSent));
    }

    public async Task<Result<Team<VenueRole>>> RevokeInvitationAsync(Guid venueId, Guid invitationId, CancellationToken cancellationToken) =>
        await store.RevokeInvitationAsync(venueId, invitationId, time.GetUtcNow(), cancellationToken)
            ? await GetAsync(venueId, cancellationToken)
            : Result<Team<VenueRole>>.Failure(AppErrors.NotFound);

    // The platform admin adds by email (plan 16.9): the account with this address joins at once and is
    // notified, any other address is invited. Sending a pending invitation again goes through here too,
    // so it adds the account directly once one exists for the address.
    public async Task<Result<VenueTeamAddition>> AddAsync(
        Guid venueId, string? email, VenueRole role, Guid actorId, CultureInfo culture, CancellationToken cancellationToken)
    {
        if (EmailAddresses.TryNormalize(email) is not { } address || !Enum.IsDefined(role))
            return Result<VenueTeamAddition>.Failure(AppErrors.InvalidRequest);

        if (await accounts.FindByEmailAsync(address, cancellationToken) is not { } account)
        {
            var invited = await InviteAsync(venueId, address, role, actorId, culture, cancellationToken);
            return invited.IsSuccess
                ? Result<VenueTeamAddition>.Success(new VenueTeamAddition(null, invited.Value, invited.Value.EmailSent))
                : Result<VenueTeamAddition>.Failure(invited.Error);
        }

        var change = await store.AddMemberAsync(venueId, account.Id, role, limits.VenueMembers, time.GetUtcNow(), cancellationToken);
        if (change != TeamChange.Done)
            return Result<VenueTeamAddition>.Failure(ToError(change));

        var noticeSent = await notifier.NotifyAsync(venueId, account.Id, actorId, culture, cancellationToken);
        var member = new TeamMember<VenueRole>(account.Id, account.DisplayName ?? account.Email, account.Email, role, AccountIsActive: true);
        return Result<VenueTeamAddition>.Success(new VenueTeamAddition(member, null, noticeSent));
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
        TeamChange.AlreadyMember => AppErrors.TeamMemberExists,
        _ => AppErrors.Unexpected
    };
}
