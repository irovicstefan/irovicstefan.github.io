using EventPlatform.Application.Common;
using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Invitations;

// Opening and accepting an invitation link (/invite/:token, plan 7.1, 16.7). Anyone with the link
// may accept it with their own account; the link is the secret, so it is single use and expires.
public sealed class InvitationService(IInvitationStore store, TimeProvider time)
{
    public async Task<Result<InvitationPreview>> PreviewAsync(string token, CancellationToken cancellationToken) =>
        UrlToken.TryHash(token) is { } tokenHash && await store.FindAsync(tokenHash, time.GetUtcNow(), cancellationToken) is { } preview
            ? Result<InvitationPreview>.Success(preview)
            : Result<InvitationPreview>.Failure(AppErrors.NotFound);

    public async Task<Result<AcceptedInvitation>> AcceptAsync(string token, Guid userId, CancellationToken cancellationToken) =>
        UrlToken.TryHash(token) is { } tokenHash && await store.AcceptAsync(tokenHash, userId, time.GetUtcNow(), cancellationToken) is { } accepted
            ? Result<AcceptedInvitation>.Success(accepted)
            : Result<AcceptedInvitation>.Failure(AppErrors.InvitationUnavailable);
}
