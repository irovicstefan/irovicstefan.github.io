using System.Globalization;
using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Invitations;
using EventPlatform.Application.Features.Teams;
using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Venues;

// The team of a venue (plan 8.2 VEN-12, 16.9, 19.1): owners and coordinators, invited by email by the
// venue's owners in the venue portal; the platform admin adds by email instead (AddAsync). The shared
// rules are in TeamService. A new venue has no owner until its owner accepts the invitation.
public sealed class VenueTeamService(
    IVenueTeamStore store,
    IAccountStore accounts,
    InvitationQuota quota,
    InvitationSender sender,
    VenueMemberNotifier notifier,
    TeamLimits limits,
    TimeProvider time)
    : TeamService<VenueRole>(store, quota, sender, time)
{
    protected override int MemberLimit => limits.VenueMembers;
    protected override AppError LastOwnerError => AppErrors.VenueLastOwner;
    protected override AppError UnavailableError => AppErrors.VenueUnavailable;

    protected override (string Token, Invitation Invitation) CreateInvitation(
        Guid teamId, VenueRole role, string email, Guid actorId, DateTimeOffset now) =>
        Invitation.ForVenue(teamId, role, email, actorId, now);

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

        var change = await store.AddMemberAsync(venueId, account.Id, role, MemberLimit, Time.GetUtcNow(), cancellationToken);
        if (change != TeamChange.Done)
            return Result<VenueTeamAddition>.Failure(ToError(change));

        var noticeSent = await notifier.NotifyAsync(venueId, account.Id, actorId, culture, cancellationToken);
        var member = new TeamMember<VenueRole>(account.Id, account.DisplayName ?? account.Email, account.Email, role, AccountIsActive: true);
        return Result<VenueTeamAddition>.Success(new VenueTeamAddition(member, null, noticeSent));
    }
}
