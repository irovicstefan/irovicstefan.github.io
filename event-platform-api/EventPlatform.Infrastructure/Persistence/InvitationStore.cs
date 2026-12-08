using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Invitations;
using EventPlatform.Application.Features.Venues;
using EventPlatform.Infrastructure.Persistence.Configurations;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

internal sealed class InvitationStore(EventPlatformDbContext db) : IInvitationStore
{
    public async Task<InvitationPreview?> FindAsync(byte[] tokenHash, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var found = await (
                from invitation in db.Invitations.AsNoTracking()
                where invitation.TokenHash == tokenHash
                // Deleted rows too: deleting revokes the link, so it reports "revoked" without any details.
                join item in db.Events.IgnoreQueryFilters([SoftDeleteConfiguration.Filter])
                    on invitation.EventId equals (Guid?)item.Id into items
                from item in items.DefaultIfEmpty()
                // The venue of the team, or the venue of the event.
                join venue in db.Venues.IgnoreQueryFilters([SoftDeleteConfiguration.Filter])
                    on invitation.VenueOrganizationId ?? item.VenueOrganizationId equals (Guid?)venue.Id into venues
                from venue in venues.DefaultIfEmpty()
                join creator in db.Users on invitation.CreatedByUserId equals creator.Id
                select new
                {
                    Invitation = invitation,
                    EventName = item == null ? null : item.Name,
                    EventDate = item == null ? (DateOnly?)null : item.Date,
                    VenueName = venue == null ? null : venue.Name,
                    CreatorName = creator.DisplayName ?? creator.Email,
                    // An event with an owner gets collaborator invitations only (see PendingOwnerHandovers).
                    EventHasOwner = item != null && db.EventMemberships.Any(membership =>
                        membership.EventId == item.Id && membership.IsActive && membership.Role == EventRole.Owner)
                })
            .SingleOrDefaultAsync(cancellationToken);
        if (found is null)
            return null;

        var link = found.Invitation;
        var status = link.StatusAt(now);
        if (status != InvitationStatus.Pending)
            return new InvitationPreview(status, link.ExpiresAtUtc, null, null, null, null, null, null);

        var fromTeam = link.VenueOrganizationId is not null || found.EventHasOwner;
        return new InvitationPreview(status, link.ExpiresAtUtc, found.EventName, found.EventDate, found.VenueName,
            link.EventRole, link.VenueRole, fromTeam ? found.CreatorName : null);
    }

    public async Task<AcceptedInvitation?> AcceptAsync(byte[] tokenHash, Guid userId, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var target = await db.Invitations.AsNoTracking()
            .Where(invitation => invitation.TokenHash == tokenHash)
            .Select(invitation => new { invitation.Id, invitation.EventId, invitation.VenueOrganizationId })
            .SingleOrDefaultAsync(cancellationToken);
        if (target is null)
            return null;

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        // Same order as every write: the event or venue first, then its invitation. A deleted event
        // or venue is gone; a deactivated venue takes no one new.
        var targetLocked = target.EventId is { } lockedEventId
            ? await db.LockEventAsync(lockedEventId, cancellationToken)
            : await db.LockVenueAsync(target.VenueOrganizationId!.Value, cancellationToken) &&
              await db.Venues.AnyAsync(venue => venue.Id == target.VenueOrganizationId && venue.IsActive, cancellationToken);
        if (!targetLocked)
            return null;
        await db.Database.SqlQuery<Guid>($"""SELECT id AS "Value" FROM invitations WHERE id = {target.Id} FOR UPDATE""")
            .ToListAsync(cancellationToken);

        // Read from the database after the lock (never a tracked copy), so a link revoked, replaced
        // or used meanwhile is not accepted.
        var invitation = await db.Invitations.AsNoTracking().SingleAsync(invitation => invitation.Id == target.Id, cancellationToken);
        if (invitation.StatusAt(now) != InvitationStatus.Pending)
            return null;

        if (invitation is { EventId: { } eventId, EventRole: { } eventRole })
            await JoinEventAsync(eventId, userId, eventRole, cancellationToken);
        else
            await JoinVenueAsync(invitation.VenueOrganizationId!.Value, userId, invitation.VenueRole!.Value, cancellationToken);

        await db.Invitations.Where(pending => pending.Id == target.Id)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(pending => pending.AcceptedAtUtc, now)
                .SetProperty(pending => pending.AcceptedByUserId, userId), cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return new AcceptedInvitation(invitation.EventId, invitation.VenueOrganizationId);
    }

    public Task<int> CountCreatedSinceAsync(Guid userId, DateTimeOffset since, CancellationToken cancellationToken) =>
        db.Invitations.CountAsync(invitation => invitation.CreatedByUserId == userId && invitation.CreatedAtUtc > since, cancellationToken);

    // Roles are ordered from the strongest (Owner = 1); an invitation never lowers an active role.
    private async Task JoinEventAsync(Guid eventId, Guid userId, EventRole role, CancellationToken cancellationToken)
    {
        var membership = await db.EventMemberships.SingleOrDefaultAsync(
            membership => membership.EventId == eventId && membership.UserId == userId, cancellationToken);
        if (membership is null)
        {
            db.EventMemberships.Add(new EventMembership { EventId = eventId, UserId = userId, Role = role });
            return;
        }

        if (!membership.IsActive || role < membership.Role)
            membership.Role = role;
        membership.IsActive = true;
    }

    private async Task JoinVenueAsync(Guid venueId, Guid userId, VenueRole role, CancellationToken cancellationToken)
    {
        var membership = await db.VenueMemberships.SingleOrDefaultAsync(
            membership => membership.VenueOrganizationId == venueId && membership.UserId == userId, cancellationToken);
        if (membership is null)
        {
            db.VenueMemberships.Add(new VenueMembership { VenueOrganizationId = venueId, UserId = userId, Role = role });
            return;
        }

        if (!membership.IsActive || role < membership.Role)
            membership.Role = role;
        membership.IsActive = true;
    }
}
