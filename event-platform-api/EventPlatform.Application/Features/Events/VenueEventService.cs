using EventPlatform.Application.Features.Invitations;
using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Events;

// Event drafts of partner venues and the invitation that makes an organizer their owner
// (plan 7.1; 8.2 VEN-02, VEN-03; 8.3 EVT-01). Callers authorize first: venue routes require the
// account's role in that venue and pass its id, admin routes require the platform role and pass null.
// Once an organizer owns the event, they manage it (plan 6.2): the venue no longer edits its name and
// date or invites. The venue owner, who created the event, can still delete it, and so can the
// platform admin (support and clean-up, plan 8.1 ADM-09).
public sealed class VenueEventService(IVenueEventStore store, InvitationQuota quota, TimeProvider time)
{

    public Task<IReadOnlyList<VenueEvent>> ListAsync(Guid? venueId, CancellationToken cancellationToken) =>
        store.ListAsync(venueId, time.GetUtcNow(), cancellationToken);

    public async Task<Result<VenueEvent>> GetAsync(Guid eventId, Guid? venueId, CancellationToken cancellationToken) =>
        await store.FindAsync(eventId, venueId, time.GetUtcNow(), cancellationToken) is { } item
            ? Result<VenueEvent>.Success(item)
            : Result<VenueEvent>.Failure(AppErrors.NotFound);

    public async Task<Result<VenueEvent>> CreateAsync(
        Guid venueId, string name, DateOnly date, Guid actorId, CancellationToken cancellationToken)
    {
        if (venueId == Guid.Empty || !TryNormalize(ref name, date))
            return Result<VenueEvent>.Failure(AppErrors.InvalidRequest);

        var item = new Event { Name = name, Date = date, VenueOrganizationId = venueId, CreatedByUserId = actorId };
        if (!await store.CreateAsync(item, cancellationToken))
            return Result<VenueEvent>.Failure(AppErrors.VenueUnavailable);

        return await GetAsync(item.Id, venueId, cancellationToken);
    }

    public async Task<Result<VenueEvent>> UpdateAsync(
        Guid eventId, Guid? venueId, string name, DateOnly date, CancellationToken cancellationToken)
    {
        if (!TryNormalize(ref name, date))
            return Result<VenueEvent>.Failure(AppErrors.InvalidRequest);

        var change = await store.UpdateAsync(eventId, venueId, name, date, cancellationToken);
        return change == EventDraftChange.Done
            ? await GetAsync(eventId, venueId, cancellationToken)
            : Result<VenueEvent>.Failure(ToError(change));
    }

    // Also an event the organizer already owns: the organizer and their collaborators lose access.
    public async Task<Result> DeleteAsync(Guid eventId, Guid? venueId, Guid actorId, CancellationToken cancellationToken)
    {
        var change = await store.DeleteAsync(eventId, venueId, actorId, time.GetUtcNow(), cancellationToken);
        return change == EventDraftChange.Done ? Result.Success() : Result.Failure(ToError(change));
    }

    // An owner invitation is for an event without an owner; the owner invites collaborators later (EVT-03).
    // Replacing the link does not take a seat (the old one is revoked), but counts toward the daily quota.
    public async Task<Result<OwnerInvitationLink>> IssueOwnerInvitationAsync(
        Guid eventId, Guid? venueId, Guid actorId, CancellationToken cancellationToken)
    {
        if (!await quota.AllowsAsync(actorId, cancellationToken))
            return Result<OwnerInvitationLink>.Failure(AppErrors.InvitationDailyLimit);

        var (token, invitation) = Invitation.ForEvent(eventId, EventRole.Owner, actorId, time.GetUtcNow());

        var change = await store.IssueOwnerInvitationAsync(venueId, invitation, cancellationToken);
        return change == EventDraftChange.Done
            ? Result<OwnerInvitationLink>.Success(new OwnerInvitationLink(token, invitation.ExpiresAtUtc))
            : Result<OwnerInvitationLink>.Failure(ToError(change));
    }

    public async Task<Result<VenueEvent>> RevokeOwnerInvitationAsync(Guid eventId, Guid? venueId, CancellationToken cancellationToken) =>
        await store.RevokeOwnerInvitationAsync(eventId, venueId, time.GetUtcNow(), cancellationToken)
            ? await GetAsync(eventId, venueId, cancellationToken)
            : Result<VenueEvent>.Failure(AppErrors.NotFound);

    private bool TryNormalize(ref string name, DateOnly date) => Event.TryNormalize(ref name, date, time.GetUtcNow());

    private static AppError ToError(EventDraftChange change) => change switch
    {
        EventDraftChange.NotFound => AppErrors.NotFound,
        EventDraftChange.HasOwner => AppErrors.EventHasOwner,
        EventDraftChange.VenueUnavailable => AppErrors.VenueUnavailable,
        _ => AppErrors.Unexpected
    };
}
