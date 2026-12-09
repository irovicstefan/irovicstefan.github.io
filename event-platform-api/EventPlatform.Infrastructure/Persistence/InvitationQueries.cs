using EventPlatform.Application.Features.Invitations;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

internal static class InvitationQueries
{
    internal static IQueryable<Invitation> Pending(this IQueryable<Invitation> invitations, DateTimeOffset now) =>
        invitations.Where(invitation =>
            invitation.AcceptedAtUtc == null && invitation.RevokedAtUtc == null && invitation.ExpiresAtUtc > now);

    // A revoked link keeps its row, so opening it later says "revoked" instead of "not found".
    internal static Task<int> RevokeAsync(this IQueryable<Invitation> invitations, DateTimeOffset now, CancellationToken cancellationToken) =>
        invitations.ExecuteUpdateAsync(setters => setters.SetProperty(invitation => invitation.RevokedAtUtc, now), cancellationToken);
}
