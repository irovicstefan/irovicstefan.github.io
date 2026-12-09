using EventPlatform.Application.Common;
using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Invitations;

// Opening and accepting an invitation link (/invite/:token, plan 7.1, 16.7, 16.9). The link is the
// secret, so it is single use and expires; it is accepted only by the account with the invited address.
public sealed class InvitationService(IInvitationStore store, TimeProvider time)
{
    // `accountEmail` is the email of the signed-in account, or null when no one is signed in.
    public async Task<Result<InvitationPreview>> PreviewAsync(string token, string? accountEmail, CancellationToken cancellationToken)
    {
        if (UrlToken.TryHash(token) is not { } tokenHash || await store.FindAsync(tokenHash, cancellationToken) is not { } details)
            return Result<InvitationPreview>.Failure(AppErrors.NotFound);

        var invitation = details.Invitation;
        var status = invitation.StatusAt(time.GetUtcNow());
        if (status != InvitationStatus.Pending)
            return Result<InvitationPreview>.Success(
                new InvitationPreview(status, invitation.ExpiresAtUtc, null, null, null, null, null, null, null, null));

        return Result<InvitationPreview>.Success(new InvitationPreview(
            status, invitation.ExpiresAtUtc, details.EventName, details.EventDate, details.VenueName,
            invitation.EventRole, invitation.VenueRole, invitation.Kind == InvitationKind.EventHandover ? null : details.CreatedByName,
            EmailAddresses.Mask(invitation.Email), accountEmail is null ? null : accountEmail == invitation.Email));
    }

    public async Task<Result<AcceptedInvitation>> AcceptAsync(string token, Guid userId, string userEmail, CancellationToken cancellationToken)
    {
        var now = time.GetUtcNow();
        if (UrlToken.TryHash(token) is not { } tokenHash ||
            await store.FindAsync(tokenHash, cancellationToken) is not { } details ||
            details.Invitation.StatusAt(now) != InvitationStatus.Pending)
            return Result<AcceptedInvitation>.Failure(AppErrors.InvitationUnavailable);

        // Checked before the atomic accept: neither the invited address nor the email of an account
        // changes (plan 16.8), so it cannot differ by the time the invitation is accepted.
        if (details.Invitation.Email != userEmail)
            return Result<AcceptedInvitation>.Failure(AppErrors.InvitationWrongAccount);

        return await store.AcceptAsync(details.Invitation, userId, now, cancellationToken) is { } accepted
            ? Result<AcceptedInvitation>.Success(accepted)
            : Result<AcceptedInvitation>.Failure(AppErrors.InvitationUnavailable);
    }
}
