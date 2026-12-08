using EventPlatform.Application.Features.Admin;
using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Invitations;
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
                EF.Functions.ILike(user.DisplayName ?? user.Email, pattern) || EF.Functions.ILike(user.Email, pattern));
        }

        return await users.OrderBy(user => user.DisplayName ?? user.Email).ThenBy(user => user.Email).ThenBy(user => user.Id)
            .Take(25)
            .Select(user => new AdminUserSummary(user.Id, user.DisplayName ?? user.Email, user.Email, user.IsActive,
                user.PlatformRole == PlatformRole.Admin,
                // Joined, so memberships of deleted venues and events are not counted.
                db.VenueMemberships.Count(membership => membership.UserId == user.Id && membership.IsActive &&
                    db.Venues.Any(venue => venue.Id == membership.VenueOrganizationId)),
                db.EventMemberships.Count(membership => membership.UserId == user.Id && membership.IsActive &&
                    db.Events.Any(item => item.Id == membership.EventId))))
            .ToListAsync(cancellationToken);
    }

    public Task<AdminUserDetail?> FindUserAsync(Guid userId, CancellationToken cancellationToken) =>
        db.Users.AsNoTracking()
            .Where(user => user.Id == userId)
            .Select(user => new AdminUserDetail(user.Id, user.DisplayName ?? user.Email, user.Email,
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

    public async Task<IReadOnlyList<AdminVenueSummary>> ListVenuesAsync(DateTimeOffset now, CancellationToken cancellationToken) =>
        await db.Venues.AsNoTracking()
            .OrderBy(venue => venue.Name).ThenBy(venue => venue.City).ThenBy(venue => venue.Id)
            .Select(venue => new AdminVenueSummary(venue.Id, venue.Name, venue.City, venue.IsActive, venue.CreatedAtUtc,
                (from membership in db.VenueMemberships
                 where membership.VenueOrganizationId == venue.Id && membership.IsActive && membership.Role == VenueRole.Owner
                 join user in db.Users on membership.UserId equals user.Id
                 orderby user.DisplayName ?? user.Email, user.Id
                 select new AdminVenueOwner(user.Id, user.DisplayName ?? user.Email, user.Email)).ToList(),
                db.Invitations.Pending(now)
                    .Where(invitation => invitation.VenueOrganizationId == venue.Id && invitation.VenueRole == VenueRole.Owner)
                    .OrderBy(invitation => invitation.Email)
                    .Select(invitation => invitation.Email)
                    .ToList()))
            .ToListAsync(cancellationToken);

    public Task<AdminVenueDetail?> FindVenueAsync(Guid venueId, CancellationToken cancellationToken) =>
        db.Venues.AsNoTracking()
            .Where(venue => venue.Id == venueId)
            .Select(venue => new AdminVenueDetail(venue.Id, venue.Name, venue.City, venue.IsActive, venue.CreatedAtUtc,
                db.Events.Count(item => item.VenueOrganizationId == venue.Id),
                venue.Address, venue.Phone, venue.Email, venue.Description, venue.ArrivalInfo))
            .SingleOrDefaultAsync(cancellationToken);

    public async Task<bool> CreateVenueAsync(VenueOrganization venue, Guid ownerUserId, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (!await db.LockActiveAccountAsync(ownerUserId, cancellationToken))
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

    public async Task CreateVenueAsync(VenueOrganization venue, Invitation ownerInvitation, CancellationToken cancellationToken)
    {
        db.Venues.Add(venue);
        db.Invitations.Add(ownerInvitation);
        await db.SaveChangesAsync(cancellationToken);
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

    public async Task<AdminChange> SetVenueActiveAsync(Guid venueId, bool isActive, DateTimeOffset now, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        // The lock waits for drafts and links being created for this venue, which hold it shared.
        if (!await db.LockVenueAsync(venueId, cancellationToken))
            return AdminChange.NotFound;

        await db.Venues.Where(venue => venue.Id == venueId)
            .ExecuteUpdateAsync(setters => setters.SetProperty(venue => venue.IsActive, isActive), cancellationToken);
        if (!isActive)
            await PendingVenueInvitations(venueId, now).RevokeAsync(now, cancellationToken);

        await transaction.CommitAsync(cancellationToken);
        return AdminChange.Done;
    }

    public async Task<AdminChange> DeleteVenueAsync(Guid venueId, Guid actorId, DateTimeOffset now, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (!await db.LockVenueAsync(venueId, cancellationToken))
            return AdminChange.NotFound;
        if (await db.Events.AnyAsync(item => item.VenueOrganizationId == venueId, cancellationToken))
            return AdminChange.HasEvents;

        await db.Venues.Where(venue => venue.Id == venueId)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(venue => venue.DeletedAtUtc, now)
                .SetProperty(venue => venue.DeletedByUserId, actorId), cancellationToken);
        await PendingVenueInvitations(venueId, now).RevokeAsync(now, cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return AdminChange.Done;
    }

    // Pending invitations into the venue and the handover invitations of its events; collaborator
    // invitations belong to the organizers and stay. The handover condition is inlined from
    // InvitationQueries.PendingOwnerHandovers, because one ExecuteUpdate cannot combine two queries.
    private IQueryable<Invitation> PendingVenueInvitations(Guid venueId, DateTimeOffset now) =>
        db.Invitations.Pending(now).Where(invitation => invitation.VenueOrganizationId == venueId ||
            (invitation.EventRole == EventRole.Owner &&
             db.Events.Any(item => item.Id == invitation.EventId && item.VenueOrganizationId == venueId) &&
             !db.EventMemberships.Any(membership =>
                 membership.EventId == invitation.EventId && membership.IsActive && membership.Role == EventRole.Owner)));
}
