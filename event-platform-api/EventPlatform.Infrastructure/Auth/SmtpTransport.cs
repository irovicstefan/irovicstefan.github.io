using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace EventPlatform.Infrastructure.Auth;

// Sends one message through the SMTP server of EmailSettings (plan 16.8): Mailpit in development, the
// provider's server in production. The mailers build the messages and log failures without personal data.
internal sealed class SmtpTransport(EmailSettings settings)
{
    public string Server => $"{settings.Host}:{settings.Port}";

    // The sender is always the configured From address.
    public async Task SendAsync(MimeMessage message, CancellationToken cancellationToken)
    {
        message.From.Add(MailboxAddress.Parse(settings.From));

        using var client = new SmtpClient();
        await client.ConnectAsync(settings.Host, settings.Port, settings.Security switch
        {
            EmailSecurity.StartTls => SecureSocketOptions.StartTls,
            EmailSecurity.SslOnConnect => SecureSocketOptions.SslOnConnect,
            _ => SecureSocketOptions.None
        }, cancellationToken);
        if (!string.IsNullOrEmpty(settings.UserName))
            await client.AuthenticateAsync(settings.UserName, settings.Password ?? "", cancellationToken);
        await client.SendAsync(new SendRequest(message), cancellationToken);
        await client.DisconnectAsync(true, cancellationToken);
    }

    // A link into the web app, which the emails point to.
    public string AppLink(string pathAndQuery) => new Uri(settings.PublicOrigin!, pathAndQuery).AbsoluteUri;
}
