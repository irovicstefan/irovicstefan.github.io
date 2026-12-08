using System.Globalization;

namespace EventPlatform.Application.Features.Venues;

// Emails an account the platform admin added to a venue team at once (plan 16.9), after the membership
// is saved. Like an invitation email (InvitationSender), a failure does not undo the change: the
// member has access anyway, and the admin is told that the email did not go out.
public sealed class VenueMemberNotifier(IVenueTeamStore store, IVenueMemberMailer mailer)
{
    // The language is the admin's, because the member's language is not known.
    public async Task<bool> NotifyAsync(Guid venueId, Guid userId, Guid actorId, CultureInfo culture, CancellationToken cancellationToken)
    {
        if (await store.FindNoticeAsync(venueId, userId, actorId, cancellationToken) is not { } notice)
            return false;

        try
        {
            await mailer.SendAsync(notice, culture, cancellationToken);
            return true;
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            // The mailer logs the cause.
            return false;
        }
    }
}
