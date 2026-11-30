using EventPlatform.Application.Features.Admin;
using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Venues;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

internal sealed class AdminDirectory(EventPlatformDbContext db) : IAdminDirectory
{
    public async Task<IReadOnlyList<AdminUserSummary>> SearchUsersAsync(string? query, bool activeOnly, CancellationToken cancellationToken)
    {
        var users = db.Users.AsNoTracking();
        if (activeOnly)
            users = users.Where(user => user.IsActive);

        if (!string.IsNullOrEmpty(query))
        {
            var escaped = query.Replace(@"\", @"\\").Replace("%", @"\%").Replace("_", @"\_");
            var pattern = $"%{escaped}%";
            var matchesId = Guid.TryParse(query, out var userId);
            users = users.Where(user => (matchesId && user.Id == userId) ||
                EF.Functions.ILike(user.DisplayName, pattern) || EF.Functions.ILike(user.Email, pattern));
        }

        return await users.OrderBy(user => user.DisplayName).ThenBy(user => user.Email).ThenBy(user => user.Id)
            .Take(25)
            .Select(user => new AdminUserSummary(user.Id, user.DisplayName, user.Email, user.IsActive,
                user.PlatformRole == PlatformRole.Admin, SignInMethod(user.Subject),
                db.VenueMemberships.Count(membership => membership.UserId == user.Id && membership.IsActive),
                db.EventMemberships.Count(membership => membership.UserId == user.Id && membership.IsActive)))
            .ToListAsync(cancellationToken);
    }

    public Task<AdminUserDetail?> FindUserAsync(Guid userId, CancellationToken cancellationToken) =>
        db.Users.AsNoTracking()
            .Where(user => user.Id == userId)
            .Select(user => new AdminUserDetail(user.Id, user.DisplayName, user.Email, SignInMethod(user.Subject),
                user.IsActive, user.PlatformRole == PlatformRole.Admin, user.CreatedAtUtc, user.LastSignInAtUtc,
                (from membership in db.VenueMemberships
                 where membership.UserId == user.Id && membership.IsActive
                 join venue in db.Venues on membership.VenueOrganizationId equals venue.Id
                 orderby venue.Name, venue.Id
                 select new AdminUserVenue(venue.Id, venue.Name, venue.City, membership.Role, venue.IsActive)).ToList(),
                (from membership in db.EventMemberships
                 where membership.UserId == user.Id && membership.IsActive
                 join item in db.Events on membership.EventId equals item.Id
                 orderby item.Date, item.Id
                 select new AdminUserEvent(item.Id, item.Name, item.Date, membership.Role)).ToList()))
            .SingleOrDefaultAsync(cancellationToken);

    public async Task<AdminChange> UpdateUserAsync(Guid actorId, Guid userId, Action<AppUser> update, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        // Locking every active admin (in a fixed order) serializes admin changes, so two admins
        // cannot remove each other's access at the same time.
        var admins = await db.Database.SqlQuery<Guid>(
                $"""SELECT id AS "Value" FROM users WHERE platform_role = 'Admin' AND is_active ORDER BY id FOR UPDATE""")
            .ToListAsync(cancellationToken);
        if (!admins.Contains(actorId))
            return AdminChange.ActorNotAdmin;

        var user = await db.Users.SingleOrDefaultAsync(user => user.Id == userId, cancellationToken);
        if (user is null)
            return AdminChange.NotFound;

        update(user);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return AdminChange.Done;
    }

    public async Task<IReadOnlyList<AdminVenueSummary>> ListVenuesAsync(CancellationToken cancellationToken) =>
        await db.Venues.AsNoTracking()
            .OrderBy(venue => venue.Name).ThenBy(venue => venue.City).ThenBy(venue => venue.Id)
            .Select(venue => new AdminVenueSummary(venue.Id, venue.Name, venue.City, venue.IsActive, venue.CreatedAtUtc,
                (from membership in db.VenueMemberships
                 where membership.VenueOrganizationId == venue.Id && membership.IsActive && membership.Role == VenueRole.Owner
                 join user in db.Users on membership.UserId equals user.Id
                 orderby user.DisplayName, user.Id
                 select new AdminVenueOwner(user.Id, user.DisplayName, user.Email)).ToList()))
            .ToListAsync(cancellationToken);

    public Task<AdminVenueDetail?> FindVenueAsync(Guid venueId, CancellationToken cancellationToken) =>
        db.Venues.AsNoTracking()
            .Where(venue => venue.Id == venueId)
            .Select(venue => new AdminVenueDetail(venue.Id, venue.Name, venue.City, venue.IsActive, venue.CreatedAtUtc,
                (from membership in db.VenueMemberships
                 where membership.VenueOrganizationId == venue.Id && membership.IsActive
                 join user in db.Users on membership.UserId equals user.Id
                 orderby membership.Role == VenueRole.Owner ? 0 : 1, user.DisplayName, user.Id
                 select new AdminVenueMember(user.Id, user.DisplayName, user.Email, membership.Role, user.IsActive)).ToList()))
            .SingleOrDefaultAsync(cancellationToken);

    public async Task<bool> CreateVenueAsync(VenueOrganization venue, Guid ownerUserId, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (!await LockActiveAccountAsync(ownerUserId, cancellationToken))
            return false;

        db.Venues.Add(venue);
        db.VenueMemberships.Add(new VenueMembership
        {
            VenueOrganizationId = venue.Id,
            UserId = ownerUserId,
            Role = VenueRole.Owner
        });
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return true;
    }

    public async Task<AdminChange> UpdateVenueAsync(Guid venueId, Action<VenueOrganization> update, CancellationToken cancellationToken)
    {
        var venue = await db.Venues.SingleOrDefaultAsync(venue => venue.Id == venueId, cancellationToken);
        if (venue is null)
            return AdminChange.NotFound;

        update(venue);
        await db.SaveChangesAsync(cancellationToken);
        return AdminChange.Done;
    }

    public async Task<AdminChange> SetVenueMemberAsync(Guid venueId, Guid userId, VenueRole role, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (!await LockVenueAsync(venueId, cancellationToken))
            return AdminChange.NotFound;
        if (!await LockActiveAccountAsync(userId, cancellationToken))
            return AdminChange.AccountUnavailable;

        var membership = await FindMembershipAsync(venueId, userId, cancellationToken);
        if (membership is { IsActive: true, Role: VenueRole.Owner } && role != VenueRole.Owner &&
            !await HasOtherActiveOwnerAsync(venueId, userId, cancellationToken))
            return AdminChange.LastOwner;

        if (membership is null)
        {
            db.VenueMemberships.Add(new VenueMembership { VenueOrganizationId = venueId, UserId = userId, Role = role });
        }
        else
        {
            // A removed member is added again by reactivating the same membership.
            membership.Role = role;
            membership.IsActive = true;
        }

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return AdminChange.Done;
    }

    public async Task<AdminChange> RemoveVenueMemberAsync(Guid venueId, Guid userId, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (!await LockVenueAsync(venueId, cancellationToken))
            return AdminChange.NotFound;

        var membership = await FindMembershipAsync(venueId, userId, cancellationToken);
        if (membership is not { IsActive: true })
            return AdminChange.NotFound;

        // Only an owner whose account is active counts: removing an owner with a deactivated
        // account does not take away the venue's last working owner.
        if (membership.Role == VenueRole.Owner &&
            await db.Users.AnyAsync(user => user.Id == userId && user.IsActive, cancellationToken) &&
            !await HasOtherActiveOwnerAsync(venueId, userId, cancellationToken))
            return AdminChange.LastOwner;

        membership.IsActive = false;
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return AdminChange.Done;
    }

    // Serializes membership changes of one venue.
    private async Task<bool> LockVenueAsync(Guid venueId, CancellationToken cancellationToken) =>
        (await db.Database.SqlQuery<Guid>($"""SELECT id AS "Value" FROM venues WHERE id = {venueId} FOR UPDATE""")
            .ToListAsync(cancellationToken)).Count > 0;

    // Keeps the account active until the transaction ends.
    private async Task<bool> LockActiveAccountAsync(Guid userId, CancellationToken cancellationToken) =>
        await db.Database.SqlQuery<bool>($"""SELECT is_active AS "Value" FROM users WHERE id = {userId} FOR SHARE""")
            .SingleOrDefaultAsync(cancellationToken);

    private Task<VenueMembership?> FindMembershipAsync(Guid venueId, Guid userId, CancellationToken cancellationToken) =>
        db.VenueMemberships.SingleOrDefaultAsync(
            membership => membership.VenueOrganizationId == venueId && membership.UserId == userId, cancellationToken);

    private Task<bool> HasOtherActiveOwnerAsync(Guid venueId, Guid userId, CancellationToken cancellationToken) =>
        (from membership in db.VenueMemberships
         where membership.VenueOrganizationId == venueId && membership.UserId != userId &&
             membership.IsActive && membership.Role == VenueRole.Owner
         join user in db.Users on membership.UserId equals user.Id
         where user.IsActive
         select membership).AnyAsync(cancellationToken);

    // Derived from the Auth0 subject prefix; evaluated on the client in the final projection.
    private static string SignInMethod(string subject) =>
        subject.StartsWith("google-oauth2|", StringComparison.Ordinal) ? "google"
        : subject.StartsWith("auth0|", StringComparison.Ordinal) ? "password"
        : "other";
}
