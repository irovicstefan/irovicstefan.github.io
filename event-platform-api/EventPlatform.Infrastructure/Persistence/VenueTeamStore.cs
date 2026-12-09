using EventPlatform.Application.Features.Invitations;
using EventPlatform.Application.Features.Teams;
using EventPlatform.Application.Features.Venues;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

internal sealed class VenueTeamStore(EventPlatformDbContext db) : IVenueTeamStore
{
    public async Task<Team<VenueRole>?> FindAsync(Guid venueId, int memberLimit, DateTimeOffset now, CancellationToken cancellationToken)
    {
        if (!await db.Venues.AnyAsync(venue => venue.Id == venueId, cancellationToken))
            return null;

        var members = await (
                from membership in db.VenueMemberships.AsNoTracking()
                where membership.VenueOrganizationId == venueId && membership.IsActive
                join user in db.Users on membership.UserId equals user.Id
                orderby membership.Role == VenueRole.Owner ? 0 : 1, user.DisplayName ?? user.Email, user.Id
                select new TeamMember<VenueRole>(user.Id, user.DisplayName ?? user.Email, user.Email, membership.Role, user.IsActive))
            .ToListAsync(cancellationToken);
        var invitations = await (
                from invitation in db.Invitations.AsNoTracking().Pending(now)
                where invitation.VenueOrganizationId == venueId
                join user in db.Users on invitation.CreatedByUserId equals user.Id
                orderby invitation.CreatedAtUtc descending, invitation.Id
                select new TeamInvitation<VenueRole>(invitation.Id, invitation.Email, invitation.VenueRole!.Value, invitation.CreatedAtUtc,
                    invitation.ExpiresAtUtc, user.DisplayName ?? user.Email))
            .ToListAsync(cancellationToken);
        return new Team<VenueRole>(members, invitations, memberLimit);
    }

    public async Task<TeamChange> AddInvitationAsync(Invitation invitation, int memberLimit, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var venueId = invitation.VenueOrganizationId!.Value;
        return await WriteAsync(venueId, async () =>
        {
            // Deactivating a venue revokes its pending invitations, so it takes no new ones.
            if (!await db.Venues.AnyAsync(venue => venue.Id == venueId && venue.IsActive, cancellationToken))
                return TeamChange.Unavailable;
            if (await HasActiveMemberAsync(venueId, invitation.Email, cancellationToken))
                return TeamChange.AlreadyMember;

            // A pending invitation to the same address is replaced, so its seat passes to the new one.
            await db.Invitations.Pending(now)
                .Where(pending => pending.VenueOrganizationId == venueId && pending.Email == invitation.Email)
                .RevokeAsync(now, cancellationToken);
            if (await SeatsTakenAsync(venueId, now, cancellationToken) >= memberLimit)
                return TeamChange.LimitReached;

            db.Invitations.Add(invitation);
            await db.SaveChangesAsync(cancellationToken);
            return TeamChange.Done;
        }, cancellationToken);
    }

    public async Task<bool> RevokeInvitationAsync(Guid venueId, Guid invitationId, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var invitations = db.Invitations.Where(invitation => invitation.Id == invitationId && invitation.VenueOrganizationId == venueId);
        if (!await invitations.AnyAsync(cancellationToken))
            return false;

        await invitations.Pending(now).RevokeAsync(now, cancellationToken);
        return true;
    }

    public Task<TeamChange> AddMemberAsync(
        Guid venueId, Guid userId, VenueRole role, int memberLimit, DateTimeOffset now, CancellationToken cancellationToken) =>
        WriteAsync(venueId, async () =>
        {
            // Like invitations: a deactivated venue takes no new members.
            if (!await db.Venues.AnyAsync(venue => venue.Id == venueId && venue.IsActive, cancellationToken))
                return TeamChange.Unavailable;
            if (!await db.LockActiveAccountAsync(userId, cancellationToken))
                return TeamChange.AccountUnavailable;

            var membership = await db.VenueMemberships.SingleOrDefaultAsync(
                membership => membership.VenueOrganizationId == venueId && membership.UserId == userId, cancellationToken);
            if (membership is { IsActive: true })
                return TeamChange.AlreadyMember;

            // The membership replaces a pending invitation to the same address, so its seat passes on.
            var email = await db.Users.Where(user => user.Id == userId).Select(user => user.Email).SingleAsync(cancellationToken);
            await db.Invitations.Pending(now)
                .Where(pending => pending.VenueOrganizationId == venueId && pending.Email == email)
                .RevokeAsync(now, cancellationToken);
            if (await SeatsTakenAsync(venueId, now, cancellationToken) >= memberLimit)
                return TeamChange.LimitReached;

            if (membership is null)
            {
                db.VenueMemberships.Add(new VenueMembership { VenueOrganizationId = venueId, UserId = userId, Role = role, CreatedAtUtc = now });
            }
            else
            {
                // A removed member is added again by reactivating the same membership.
                membership.Role = role;
                membership.IsActive = true;
            }

            await db.SaveChangesAsync(cancellationToken);
            return TeamChange.Done;
        }, cancellationToken);

    public Task<TeamChange> SetMemberRoleAsync(Guid venueId, Guid userId, VenueRole role, CancellationToken cancellationToken) =>
        WriteAsync(venueId, async () =>
            await FindActiveMembershipAsync(venueId, userId, cancellationToken) is { } membership
                ? await ChangeRoleAsync(membership, role, cancellationToken)
                : TeamChange.NotFound, cancellationToken);

    public Task<TeamChange> RemoveMemberAsync(Guid venueId, Guid userId, CancellationToken cancellationToken) =>
        WriteAsync(venueId, async () =>
        {
            var membership = await FindActiveMembershipAsync(venueId, userId, cancellationToken);
            if (membership is null)
                return TeamChange.NotFound;
            // Only an owner whose account is active counts: removing an owner with a deactivated
            // account does not take away the venue's last working owner.
            if (membership.Role == VenueRole.Owner &&
                await db.Users.AnyAsync(user => user.Id == userId && user.IsActive, cancellationToken) &&
                !await HasOtherActiveOwnerAsync(venueId, userId, cancellationToken))
                return TeamChange.LastOwner;

            membership.IsActive = false;
            await db.SaveChangesAsync(cancellationToken);
            return TeamChange.Done;
        }, cancellationToken);

    public Task<VenueMemberNotice?> FindNoticeAsync(Guid venueId, Guid userId, Guid actorId, CancellationToken cancellationToken) =>
        (from membership in db.VenueMemberships.AsNoTracking()
         where membership.VenueOrganizationId == venueId && membership.UserId == userId && membership.IsActive
         join venue in db.Venues on membership.VenueOrganizationId equals venue.Id
         join user in db.Users on membership.UserId equals user.Id
         from actor in db.Users
         where actor.Id == actorId
         select new VenueMemberNotice(venue.Id, venue.Name, user.Email, membership.Role, actor.DisplayName ?? actor.Email))
        .SingleOrDefaultAsync(cancellationToken);

    private async Task<TeamChange> ChangeRoleAsync(VenueMembership membership, VenueRole role, CancellationToken cancellationToken)
    {
        if (membership.Role == VenueRole.Owner && role != VenueRole.Owner &&
            !await HasOtherActiveOwnerAsync(membership.VenueOrganizationId, membership.UserId, cancellationToken))
            return TeamChange.LastOwner;

        membership.Role = role;
        await db.SaveChangesAsync(cancellationToken);
        return TeamChange.Done;
    }

    // Changes of one venue (status, deletion, members, invitations) are serialized by its row lock.
    // NotFound, with nothing written, when the venue does not exist or is deleted.
    private async Task<TeamChange> WriteAsync(Guid venueId, Func<Task<TeamChange>> write, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (!await db.LockVenueAsync(venueId, cancellationToken))
            return TeamChange.NotFound;

        var result = await write();
        await transaction.CommitAsync(cancellationToken);
        return result;
    }

    private async Task<int> SeatsTakenAsync(Guid venueId, DateTimeOffset now, CancellationToken cancellationToken) =>
        await db.VenueMemberships.CountAsync(membership => membership.VenueOrganizationId == venueId && membership.IsActive, cancellationToken) +
        await db.Invitations.Pending(now).CountAsync(invitation => invitation.VenueOrganizationId == venueId, cancellationToken);

    // A member whose account is deactivated counts too: a new invitation would not change anything.
    private Task<bool> HasActiveMemberAsync(Guid venueId, string email, CancellationToken cancellationToken) =>
        (from membership in db.VenueMemberships
         where membership.VenueOrganizationId == venueId && membership.IsActive
         join user in db.Users on membership.UserId equals user.Id
         where user.Email == email
         select membership).AnyAsync(cancellationToken);

    private Task<VenueMembership?> FindActiveMembershipAsync(Guid venueId, Guid userId, CancellationToken cancellationToken) =>
        db.VenueMemberships.SingleOrDefaultAsync(
            membership => membership.VenueOrganizationId == venueId && membership.UserId == userId && membership.IsActive, cancellationToken);

    private Task<bool> HasOtherActiveOwnerAsync(Guid venueId, Guid userId, CancellationToken cancellationToken) =>
        (from membership in db.VenueMemberships
         where membership.VenueOrganizationId == venueId && membership.UserId != userId &&
             membership.IsActive && membership.Role == VenueRole.Owner
         join user in db.Users on membership.UserId equals user.Id
         where user.IsActive
         select membership).AnyAsync(cancellationToken);
}
