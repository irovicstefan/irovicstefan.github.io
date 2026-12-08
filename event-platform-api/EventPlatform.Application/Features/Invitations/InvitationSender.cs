using System.Globalization;

namespace EventPlatform.Application.Features.Invitations;

// Emails a newly issued invitation to its address (plan 16.9), after it is saved. The invitation is
// valid whether or not the email goes out: a failure is reported to the sender, who can copy the link
// or send the invitation again.
public sealed class InvitationSender(IInvitationStore store, IInvitationMailer mailer)
{
    // The language is the sender's, because the language of the invited person is not known yet.
    public async Task<bool> SendAsync(Invitation invitation, string token, CultureInfo culture, CancellationToken cancellationToken)
    {
        if (await store.FindAsync(invitation.TokenHash, cancellationToken) is not { } details)
            return false;

        try
        {
            await mailer.SendAsync(details, token, culture, cancellationToken);
            return true;
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            // The mailer logs the cause.
            return false;
        }
    }
}
