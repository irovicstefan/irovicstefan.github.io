using System.Globalization;
using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Invitations;
using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Events;

// Event drafts of partner venues and the invitation that makes an organizer their owner
// (plan 7.1; 8.2 VEN-02, VEN-03; 8.3 EVT-01). Callers authorize first: venue routes require the
// account's role in that venue and pass its id, admin routes require the platform role and pass null.
// Once an organizer owns the event, they manage it (plan 6.2): the venue no longer renames it or
// invites, but still changes the date, which is agreed with the venue (plan 19.1); the owners get an
// email about it (EVT-09). The venue owner, who created the event, can still delete it, and so can the
// platform admin (support and clean-up, plan 8.1 ADM-09).
public sealed class VenueEventService(
    IVenueEventStore store, InvitationQuota quota, InvitationSender sender, IEventDateMailer dateMailer, TimeProvider time)
{
    public Task<IReadOnlyList<VenueEvent>> ListAsync(Guid? venueId, CancellationToken cancellationToken) =>
        store.ListAsync(venueId, time.GetUtcNow(), cancellationToken);

    public async Task<Result<VenueEvent>> GetAsync(Guid eventId, Guid? venueId, CancellationToken cancellationToken) =>
        await store.FindAsync(eventId, venueId, time.GetUtcNow(), cancellationToken) is { } item
            ? Result<VenueEvent>.Success(item)
            : Result<VenueEvent>.Failure(AppErrors.NotFound);

    // The event gets its own copy of each chosen hall's scheme; without a choice, of the venue's only hall
    // (plan 8.5). A venue with several halls may choose later, and add or remove halls on the event page.
    public async Task<Result<VenueEvent>> CreateAsync(
        Guid venueId, string name, DateOnly date, IReadOnlyList<Guid>? hallIds, Guid actorId, CancellationToken cancellationToken)
    {
        if (venueId == Guid.Empty || !Event.TryNormalize(ref name, date, null, time.GetUtcNow()))
            return Result<VenueEvent>.Failure(AppErrors.InvalidRequest);

        var item = new Event { Name = name, Date = date, VenueOrganizationId = venueId, CreatedByUserId = actorId, CreatedAtUtc = time.GetUtcNow() };
        var change = await store.CreateAsync(item, hallIds?.Distinct().ToList() ?? [], cancellationToken);
        return change == EventDraftChange.Done
            ? await GetAsync(item.Id, venueId, cancellationToken)
            : Result<VenueEvent>.Failure(ToError(change));
    }

    // `culture` is the language of the date email: the account's language is not stored, so it is the one
    // of whoever changes the date, as with venue team notices.
    // Without a name only the date changes.
    public async Task<Result<VenueEvent>> UpdateAsync(
        Guid eventId, Guid? venueId, string? name, DateOnly date, CultureInfo culture, CancellationToken cancellationToken)
    {
        if (await store.FindAsync(eventId, venueId, time.GetUtcNow(), cancellationToken) is not { } saved)
            return Result<VenueEvent>.Failure(AppErrors.NotFound);
        var checkedName = name ?? saved.Name;
        if (!Event.TryNormalize(ref checkedName, date, saved.Date, time.GetUtcNow()))
            return Result<VenueEvent>.Failure(AppErrors.InvalidRequest);

        var change = await store.UpdateAsync(eventId, venueId, name is null ? null : checkedName, date, cancellationToken);
        if (change != EventDraftChange.Done)
            return Result<VenueEvent>.Failure(ToError(change));

        if (date != saved.Date)
            await NotifyDateAsync(eventId, saved.Date, culture, cancellationToken);
        return await GetAsync(eventId, venueId, cancellationToken);
    }

    // Also an event the organizer already owns: the organizer and their collaborators lose access.
    public async Task<Result> DeleteAsync(Guid eventId, Guid? venueId, Guid actorId, CancellationToken cancellationToken)
    {
        var change = await store.DeleteAsync(eventId, venueId, actorId, time.GetUtcNow(), cancellationToken);
        return change == EventDraftChange.Done ? Result.Success() : Result.Failure(ToError(change));
    }

    // An owner invitation is for an event without an owner; the owner invites collaborators later (EVT-03).
    // It is emailed to the organizer (plan 16.9). A new one, to the same or another address, replaces the
    // pending one, so sending again renews the link; it does not take a seat but counts toward the daily quota.
    public async Task<Result<OwnerInvitationLink>> IssueOwnerInvitationAsync(
        Guid eventId, Guid? venueId, string? email, Guid actorId, CultureInfo culture, CancellationToken cancellationToken)
    {
        if (EmailAddresses.TryNormalize(email) is not { } address)
            return Result<OwnerInvitationLink>.Failure(AppErrors.InvalidRequest);
        if (!await quota.AllowsAsync(actorId, cancellationToken))
            return Result<OwnerInvitationLink>.Failure(AppErrors.InvitationDailyLimit);

        var (token, invitation) = Invitation.ForEventHandover(eventId, address, actorId, time.GetUtcNow());
        var change = await store.IssueOwnerInvitationAsync(venueId, invitation, cancellationToken);
        if (change != EventDraftChange.Done)
            return Result<OwnerInvitationLink>.Failure(ToError(change));

        var emailSent = await sender.SendAsync(invitation, token, culture, cancellationToken);
        return Result<OwnerInvitationLink>.Success(new OwnerInvitationLink(address, token, invitation.ExpiresAtUtc, emailSent));
    }

    public async Task<Result<VenueEvent>> RevokeOwnerInvitationAsync(Guid eventId, Guid? venueId, CancellationToken cancellationToken) =>
        await store.RevokeOwnerInvitationAsync(eventId, venueId, time.GetUtcNow(), cancellationToken)
            ? await GetAsync(eventId, venueId, cancellationToken)
            : Result<VenueEvent>.Failure(AppErrors.NotFound);

    // Like an invitation email, a failure does not undo the change: the owners see the new date in the app
    // anyway. Each owner gets their own email, sent side by side so the request waits for one send only,
    // and one bad address does not stop the others.
    private async Task NotifyDateAsync(Guid eventId, DateOnly previousDate, CultureInfo culture, CancellationToken cancellationToken)
    {
        if (await store.FindDateNoticeAsync(eventId, previousDate, cancellationToken) is not { } notice)
            return;

        await Task.WhenAll(notice.OwnerEmails.Select(async email =>
        {
            try
            {
                await dateMailer.SendAsync(notice, email, culture, cancellationToken);
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                // The mailer logs the cause.
            }
        }));
    }

    private static AppError ToError(EventDraftChange change) => change switch
    {
        EventDraftChange.NotFound => AppErrors.NotFound,
        EventDraftChange.HasOwner => AppErrors.EventHasOwner,
        EventDraftChange.VenueUnavailable => AppErrors.VenueUnavailable,
        EventDraftChange.HallNotFound => AppErrors.InvalidRequest,
        _ => AppErrors.Unexpected
    };
}
