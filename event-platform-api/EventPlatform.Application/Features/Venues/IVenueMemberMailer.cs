using System.Globalization;

namespace EventPlatform.Application.Features.Venues;

// Tells an account that the platform admin added it to a venue team (plan 16.9), in the given language.
// Throws when the email cannot be sent.
public interface IVenueMemberMailer
{
    Task SendAsync(VenueMemberNotice notice, CultureInfo culture, CancellationToken cancellationToken);
}
