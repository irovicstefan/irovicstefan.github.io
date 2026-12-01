using EventPlatform.Application.Features.Teams;

namespace EventPlatform.Application.Features.Invitations;

// How many invitations one account may create in 24 hours (plan 19.1), whatever they are for.
// Checked before issuing; two links issued at the same moment may both pass, which is harmless.
public sealed class InvitationQuota(IInvitationStore store, TeamLimits limits, TimeProvider time)
{
    private static readonly TimeSpan Window = TimeSpan.FromDays(1);

    public async Task<bool> AllowsAsync(Guid actorId, CancellationToken cancellationToken) =>
        await store.CountCreatedSinceAsync(actorId, time.GetUtcNow() - Window, cancellationToken) < limits.InvitationsPerAccountPerDay;
}
