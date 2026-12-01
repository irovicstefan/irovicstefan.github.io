using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Invitations;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

internal static class InvitationQueries
{
    internal static IQueryable<Invitation> Pending(this IQueryable<Invitation> invitations, DateTimeOffset now) =>
        invitations.Where(invitation =>
            invitation.AcceptedAtUtc == null && invitation.RevokedAtUtc == null && invitation.ExpiresAtUtc > now);

    // The owner invitations a venue or the admin issues to hand an event over to its organizer: they
    // exist only while the event has no owner. Owner invitations of an event that has an owner come
    // from its owners (EVT-03) and belong to them.
    internal static IQueryable<Invitation> PendingOwnerHandovers(this EventPlatformDbContext db, DateTimeOffset now) =>
        db.Invitations.Pending(now).Where(invitation => invitation.EventRole == EventRole.Owner &&
            !db.EventMemberships.Any(membership =>
                membership.EventId == invitation.EventId && membership.IsActive && membership.Role == EventRole.Owner));

    // A revoked link keeps its row, so opening it later says "revoked" instead of "not found".
    internal static Task<int> RevokeAsync(this IQueryable<Invitation> invitations, DateTimeOffset now, CancellationToken cancellationToken) =>
        invitations.ExecuteUpdateAsync(setters => setters.SetProperty(invitation => invitation.RevokedAtUtc, now), cancellationToken);
}
