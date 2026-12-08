using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Venues;
using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Admin;

// Platform administration of accounts and partner venues (plan 8.1 ADM-01, ADM-05; 19.1). Venue teams
// are managed through VenueTeamService, like in the venue portal.
public sealed class AdminService(IAdminDirectory directory, IUserSessionStore sessions, TimeProvider time)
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
        directory.ListVenuesAsync(cancellationToken);

    public async Task<Result<AdminVenueDetail>> GetVenueAsync(Guid venueId, CancellationToken cancellationToken) =>
        await directory.FindVenueAsync(venueId, cancellationToken) is { } venue
            ? Result<AdminVenueDetail>.Success(venue)
            : Result<AdminVenueDetail>.Failure(AppErrors.NotFound);

    public async Task<Result<CreatedVenue>> CreateVenueAsync(string name, string city, Guid ownerUserId, CancellationToken cancellationToken)
    {
        if (!TryNormalize(ref name, ref city) || ownerUserId == Guid.Empty)
            return Result<CreatedVenue>.Failure(AppErrors.InvalidRequest);

        var venue = new VenueOrganization { Name = name, City = city };
        if (!await directory.CreateVenueAsync(venue, ownerUserId, cancellationToken))
            return Result<CreatedVenue>.Failure(AppErrors.VenueMemberUnavailable);

        return Result<CreatedVenue>.Success(new CreatedVenue(venue.Id, venue.Name, venue.City, ownerUserId));
    }

    // Name and city identify the partner, so only the admin changes them; the profile is shared with
    // the venue owners (VenueService.UpdateProfileAsync).
    public async Task<Result<AdminVenueDetail>> UpdateVenueAsync(
        Guid venueId, string name, string city, VenueProfileDetails? profile, CancellationToken cancellationToken)
    {
        if (!TryNormalize(ref name, ref city) || profile is null)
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
        AdminChange.AccountUnavailable => AppErrors.VenueMemberUnavailable,
        AdminChange.HasEvents => AppErrors.VenueHasEvents,
        _ => AppErrors.Unexpected
    };
}
