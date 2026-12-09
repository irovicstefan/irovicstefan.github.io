using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Invitations;
using EventPlatform.Application.Features.Teams;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

internal sealed class EventTeamStore(EventPlatformDbContext db) : IEventTeamStore
{
    public async Task<Team<EventRole>?> FindAsync(Guid eventId, int memberLimit, DateTimeOffset now, CancellationToken cancellationToken)
    {
        if (!await db.Events.AnyAsync(item => item.Id == eventId, cancellationToken))
            return null;

        var members = await (
                from membership in db.EventMemberships.AsNoTracking()
                where membership.EventId == eventId && membership.IsActive
                join user in db.Users on membership.UserId equals user.Id
                // Roles are stored as text, so their order is spelled out: owners, editors, viewers.
                orderby membership.Role == EventRole.Owner ? 0 : membership.Role == EventRole.Editor ? 1 : 2, user.DisplayName ?? user.Email, user.Id
                select new TeamMember<EventRole>(user.Id, user.DisplayName ?? user.Email, user.Email, membership.Role, user.IsActive))
            .ToListAsync(cancellationToken);
        var invitations = await (
                from invitation in db.Invitations.AsNoTracking().Pending(now)
                where invitation.EventId == eventId && invitation.Kind == InvitationKind.EventTeam
                join user in db.Users on invitation.CreatedByUserId equals user.Id
                orderby invitation.CreatedAtUtc descending, invitation.Id
                select new TeamInvitation<EventRole>(invitation.Id, invitation.Email, invitation.EventRole!.Value, invitation.CreatedAtUtc,
                    invitation.ExpiresAtUtc, user.DisplayName ?? user.Email))
            .ToListAsync(cancellationToken);
        return new Team<EventRole>(members, invitations, memberLimit);
    }

    public async Task<TeamChange> AddInvitationAsync(Invitation invitation, int memberLimit, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var eventId = invitation.EventId!.Value;
        return await WriteAsync(eventId, async () =>
        {
            if (await HasActiveMemberAsync(eventId, invitation.Email, cancellationToken))
                return TeamChange.AlreadyMember;

            // A pending invitation to the same address is replaced, so its seat passes to the new one.
            await db.Invitations.Pending(now)
                .Where(pending => pending.EventId == eventId && pending.Kind == InvitationKind.EventTeam && pending.Email == invitation.Email)
                .RevokeAsync(now, cancellationToken);
            if (await SeatsTakenAsync(eventId, now, cancellationToken) >= memberLimit)
                return TeamChange.LimitReached;

            db.Invitations.Add(invitation);
            await db.SaveChangesAsync(cancellationToken);
            return TeamChange.Done;
        }, cancellationToken);
    }

    public async Task<bool> RevokeInvitationAsync(Guid eventId, Guid invitationId, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var invitations = db.Invitations.Where(invitation =>
            invitation.Id == invitationId && invitation.EventId == eventId && invitation.Kind == InvitationKind.EventTeam);
        if (!await invitations.AnyAsync(cancellationToken))
            return false;

        await invitations.Pending(now).RevokeAsync(now, cancellationToken);
        return true;
    }

    public Task<TeamChange> SetMemberRoleAsync(Guid eventId, Guid userId, EventRole role, CancellationToken cancellationToken) =>
        WriteAsync(eventId, async () =>
        {
            var membership = await FindActiveMembershipAsync(eventId, userId, cancellationToken);
            if (membership is null)
                return TeamChange.NotFound;
            if (membership.Role == EventRole.Owner && role != EventRole.Owner && !await HasOtherActiveOwnerAsync(eventId, userId, cancellationToken))
                return TeamChange.LastOwner;

            membership.Role = role;
            await db.SaveChangesAsync(cancellationToken);
            return TeamChange.Done;
        }, cancellationToken);

    public Task<TeamChange> RemoveMemberAsync(Guid eventId, Guid userId, CancellationToken cancellationToken) =>
        WriteAsync(eventId, async () =>
        {
            var membership = await FindActiveMembershipAsync(eventId, userId, cancellationToken);
            if (membership is null)
                return TeamChange.NotFound;
            // Like venue owners: removing an owner whose account is deactivated does not take away the
            // event's last working owner.
            if (membership.Role == EventRole.Owner &&
                await db.Users.AnyAsync(user => user.Id == userId && user.IsActive, cancellationToken) &&
                !await HasOtherActiveOwnerAsync(eventId, userId, cancellationToken))
                return TeamChange.LastOwner;

            membership.IsActive = false;
            await db.SaveChangesAsync(cancellationToken);
            return TeamChange.Done;
        }, cancellationToken);

    // NotFound, with nothing written, when the event does not exist or is deleted.
    private async Task<TeamChange> WriteAsync(Guid eventId, Func<Task<TeamChange>> write, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (!await db.LockEventAsync(eventId, cancellationToken))
            return TeamChange.NotFound;

        var result = await write();
        await transaction.CommitAsync(cancellationToken);
        return result;
    }

    private async Task<int> SeatsTakenAsync(Guid eventId, DateTimeOffset now, CancellationToken cancellationToken) =>
        await db.EventMemberships.CountAsync(membership => membership.EventId == eventId && membership.IsActive, cancellationToken) +
        await db.Invitations.Pending(now).CountAsync(
            invitation => invitation.EventId == eventId && invitation.Kind == InvitationKind.EventTeam, cancellationToken);

    // A member whose account is deactivated counts too: a new invitation would not change anything.
    private Task<bool> HasActiveMemberAsync(Guid eventId, string email, CancellationToken cancellationToken) =>
        (from membership in db.EventMemberships
         where membership.EventId == eventId && membership.IsActive
         join user in db.Users on membership.UserId equals user.Id
         where user.Email == email
         select membership).AnyAsync(cancellationToken);

    private Task<EventMembership?> FindActiveMembershipAsync(Guid eventId, Guid userId, CancellationToken cancellationToken) =>
        db.EventMemberships.SingleOrDefaultAsync(
            membership => membership.EventId == eventId && membership.UserId == userId && membership.IsActive, cancellationToken);

    private Task<bool> HasOtherActiveOwnerAsync(Guid eventId, Guid userId, CancellationToken cancellationToken) =>
        (from membership in db.EventMemberships
         where membership.EventId == eventId && membership.UserId != userId &&
             membership.IsActive && membership.Role == EventRole.Owner
         join user in db.Users on membership.UserId equals user.Id
         where user.IsActive
         select membership).AnyAsync(cancellationToken);
}
