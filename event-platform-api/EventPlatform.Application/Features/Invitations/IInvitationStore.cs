namespace EventPlatform.Application.Features.Invitations;

public interface IInvitationStore
{
    // In any state, so a used, revoked or expired link can say so.
    Task<InvitationDetails?> FindAsync(byte[] tokenHash, CancellationToken cancellationToken);
    // Null when the invitation does not exist or is no longer pending, or its event or venue is gone.
    Task<AcceptedInvitation?> AcceptAsync(byte[] tokenHash, Guid userId, DateTimeOffset now, CancellationToken cancellationToken);
    // Invitations the account created since `since`, whatever their state now.
    Task<int> CountCreatedSinceAsync(Guid userId, DateTimeOffset since, CancellationToken cancellationToken);
}
