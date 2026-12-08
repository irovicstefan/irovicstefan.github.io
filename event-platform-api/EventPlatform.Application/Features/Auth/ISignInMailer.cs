using System.Globalization;

namespace EventPlatform.Application.Features.Auth;

// Sends the sign-in email: the code and the link to /login/verify with the token, in the given language.
public interface ISignInMailer
{
    Task SendAsync(string email, string code, string linkToken, TimeSpan lifetime, CultureInfo culture, CancellationToken cancellationToken);
}
