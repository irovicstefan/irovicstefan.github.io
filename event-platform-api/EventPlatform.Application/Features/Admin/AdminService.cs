using System.Globalization;
using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Invitations;
using EventPlatform.Application.Features.Venues;
using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Admin;

// Platform administration of accounts and partner venues (plan 8.1 ADM-01, ADM-05; 19.1). Venue teams
// are managed through VenueTeamService, like in the venue portal.
public sealed class AdminService(
    IAdminDirectory directory,
    IAccountStore accounts,
    IUserSessionStore sessions,
    InvitationQuota quota,
    InvitationSender sender,
    VenueMemberNotifier notifier,
    TimeProvider time)
{
    public Task<IReadOnlyList<AdminUserSummary>> SearchUsersAsync(string? query, bool activeOnly, CancellationToken cancellationToken) =>
        directory.SearchUsersAsync(query?.Trim(), activeOnly, cancellationToken);

    public async Task<Result<AdminUserDetail>> GetUserAsync(Guid userId, CancellationToken cancellationToken) =>
        await directory.FindUserAsync(userId, cancellationToken) is { } user
            ? Result<AdminUserDetail>.Success(user)
            : Result<AdminUserDetail>.Failure(AppErrors.NotFound);

    // Deactivating also ends every session of the account at once (plan 16.8).
    public async Task<Result<AdminUserDetail>> SetUserActiveAsync(Guid actorId, Guid userId, bool isActive, CancellationToken cancellationToken)
    {
        var result = await ChangeUserAsync(actorId, userId, user => user.IsActive = isActive, cancellationToken);
        if (result.IsSuccess && !isActive)
            await sessions.RevokeAllAsync(userId, null, time.GetUtcNow(), cancellationToken);
        return result;
    }

    public Task<Result<AdminUserDetail>> SetUserAdminAsync(Guid actorId, Guid userId, bool isAdmin, CancellationToken cancellationToken) =>
        ChangeUserAsync(actorId, userId, user => user.PlatformRole = isAdmin ? PlatformRole.Admin : null, cancellationToken);

    public Task<IReadOnlyList<AdminVenueSummary>> ListVenuesAsync(CancellationToken cancellationToken) =>
        directory.ListVenuesAsync(time.GetUtcNow(), cancellationToken);

    public async Task<Result<AdminVenueDetail>> GetVenueAsync(Guid venueId, CancellationToken cancellationToken) =>
        await directory.FindVenueAsync(venueId, cancellationToken) is { } venue
            ? Result<AdminVenueDetail>.Success(venue)
            : Result<AdminVenueDetail>.Failure(AppErrors.NotFound);

    // The owner is given by email (plan 16.9): an existing account becomes the owner at once and is
    // notified; for any other address the venue starts without an owner and the address gets an owner
    // invitation, which counts toward the admin's daily invitations. Emails go out after saving.
    public async Task<Result<CreatedVenue>> CreateVenueAsync(
        string name, string city, string? ownerEmail, Guid actorId, CultureInfo culture, CancellationToken cancellationToken)
    {
        if (!TryNormalize(ref name, ref city) || EmailAddresses.TryNormalize(ownerEmail) is not { } address)
            return Result<CreatedVenue>.Failure(AppErrors.InvalidRequest);

        var venue = new VenueOrganization { Name = name, City = city, CreatedAtUtc = time.GetUtcNow() };
        if (await accounts.FindByEmailAsync(address, cancellationToken) is { } owner)
        {
            if (!await directory.CreateVenueAsync(venue, owner.Id, cancellationToken))
                return Result<CreatedVenue>.Failure(AppErrors.VenueMemberUnavailable);

            var noticeSent = await notifier.NotifyAsync(venue.Id, owner.Id, actorId, culture, cancellationToken);
            return Result<CreatedVenue>.Success(new CreatedVenue(venue.Id, venue.Name, venue.City, address, OwnerAdded: true, noticeSent));
        }

        if (!await quota.AllowsAsync(actorId, cancellationToken))
            return Result<CreatedVenue>.Failure(AppErrors.InvitationDailyLimit);

        var (token, invitation) = Invitation.ForVenue(venue.Id, VenueRole.Owner, address, actorId, time.GetUtcNow());
        await directory.CreateVenueAsync(venue, invitation, cancellationToken);
        var emailSent = await sender.SendAsync(invitation, token, culture, cancellationToken);
        return Result<CreatedVenue>.Success(new CreatedVenue(venue.Id, venue.Name, venue.City, address, OwnerAdded: false, emailSent));
    }

    // Name and city identify the partner, so only the admin changes them; the profile is shared with
    // the venue owners (VenueService.UpdateProfileAsync).
    public async Task<Result<AdminVenueDetail>> UpdateVenueAsync(
        Guid venueId, string name, string city, string? address, string? phone, string? email, string? description,
        string? arrivalInfo, CancellationToken cancellationToken)
    {
        if (!TryNormalize(ref name, ref city) ||
            VenueProfileDetails.TryNormalize(address, phone, email, description, arrivalInfo) is not { } profile)
            return Result<AdminVenueDetail>.Failure(AppErrors.InvalidRequest);

        return await ChangeVenueAsync(venueId, directory.UpdateVenueAsync(venueId, venue =>
        {
            venue.Name = name;
            venue.City = city;
            profile.ApplyTo(venue);
        }, cancellationToken), cancellationToken);
    }

    // A deactivated venue disappears from its members' portals; its data and memberships stay, and
    // organizers keep their events (plan 6.2).
    public async Task<Result<AdminVenueDetail>> SetVenueActiveAsync(Guid venueId, bool isActive, CancellationToken cancellationToken) =>
        await ChangeVenueAsync(venueId, directory.SetVenueActiveAsync(venueId, isActive, time.GetUtcNow(), cancellationToken), cancellationToken);

    // Deleting is for a venue created by mistake: only one without events, and only logically.
    public async Task<Result> DeleteVenueAsync(Guid venueId, Guid actorId, CancellationToken cancellationToken)
    {
        var change = await directory.DeleteVenueAsync(venueId, actorId, time.GetUtcNow(), cancellationToken);
        return change == AdminChange.Done ? Result.Success() : Result.Failure(ToError(change));
    }

    // An admin never changes their own access. The acting admin therefore stays an active admin,
    // which keeps at least one on the platform without a separate "last admin" rule.
    private async Task<Result<AdminUserDetail>> ChangeUserAsync(
        Guid actorId, Guid userId, Action<AppUser> update, CancellationToken cancellationToken)
    {
        if (actorId == userId)
            return Result<AdminUserDetail>.Failure(AppErrors.AdminSelfChange);

        var change = await directory.UpdateUserAsync(actorId, userId, update, cancellationToken);
        return change == AdminChange.Done
            ? await GetUserAsync(userId, cancellationToken)
            : Result<AdminUserDetail>.Failure(ToError(change));
    }

    private async Task<Result<AdminVenueDetail>> ChangeVenueAsync(
        Guid venueId, Task<AdminChange> write, CancellationToken cancellationToken)
    {
        var change = await write;
        return change == AdminChange.Done
            ? await GetVenueAsync(venueId, cancellationToken)
            : Result<AdminVenueDetail>.Failure(ToError(change));
    }

    private static bool TryNormalize(ref string name, ref string city)
    {
        name = name.Trim();
        city = city.Trim();
        return name.Length is > 0 and <= VenueOrganization.MaxNameLength &&
            city.Length is > 0 and <= VenueOrganization.MaxCityLength;
    }

    private static AppError ToError(AdminChange change) => change switch
    {
        AdminChange.NotFound => AppErrors.NotFound,
        AdminChange.ActorNotAdmin => AppErrors.AccessDenied,
        AdminChange.HasEvents => AppErrors.VenueHasEvents,
        _ => AppErrors.Unexpected
    };
}
