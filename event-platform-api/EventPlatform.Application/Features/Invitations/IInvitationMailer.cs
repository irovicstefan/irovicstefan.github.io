using System.Globalization;

namespace EventPlatform.Application.Features.Invitations;

// Sends an invitation to its address (plan 16.9): who invites, to what and with which role, and the
// link to /invite/:token with the token, in the given language. Throws when the email cannot be sent.
public interface IInvitationMailer
{
    Task SendAsync(InvitationDetails details, string token, CultureInfo culture, CancellationToken cancellationToken);
}
