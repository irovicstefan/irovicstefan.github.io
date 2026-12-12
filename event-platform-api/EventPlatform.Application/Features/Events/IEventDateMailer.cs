using System.Globalization;

namespace EventPlatform.Application.Features.Events;

// Tells one owner of an event that the venue changed its date, in the given language. Throws when the
// email cannot be sent.
public interface IEventDateMailer
{
    Task SendAsync(EventDateNotice notice, string email, CultureInfo culture, CancellationToken cancellationToken);
}
