using System.Globalization;
using System.Net;
using System.Resources;
using EventPlatform.Application.Features.Auth;
using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Logging;
using MimeKit;

namespace EventPlatform.Infrastructure.Auth;

// The sign-in email (plan 16.8): the code in the subject and the body, and a link to /login/verify that
// the web app posts to the API, so mail scanners that open links do not use it up. Plain text and
// HTML, in the person's language (Resources/SignInEmail*.resx).
internal sealed class SmtpSignInMailer(EmailSettings settings, ILogger<SmtpSignInMailer> logger) : ISignInMailer
{
    private static readonly ResourceManager Texts = new("EventPlatform.Infrastructure.Resources.SignInEmail", typeof(SmtpSignInMailer).Assembly);

    public async Task SendAsync(string email, string code, string linkToken, TimeSpan lifetime, CultureInfo culture, CancellationToken cancellationToken)
    {
        string Text(string name) => Texts.GetString(name, culture) ?? name;
        var link = new Uri(settings.PublicOrigin!, $"/login/verify?token={Uri.EscapeDataString(linkToken)}").AbsoluteUri;
        var minutes = ((int)lifetime.TotalMinutes).ToString(culture);
        var validity = string.Format(culture, Text("Validity"), minutes);

        var message = new MimeMessage { Subject = string.Format(culture, Text("Subject"), code) };
        message.From.Add(MailboxAddress.Parse(settings.From));
        message.To.Add(MailboxAddress.Parse(email));
        message.Body = new BodyBuilder
        {
            TextBody = $"{Text("Intro")}\n\n{code}\n\n{Text("LinkIntro")}\n{link}\n\n{validity}\n\n{Text("Ignore")}\n\n{Text("Signature")}\n",
            HtmlBody = $"""
                <!DOCTYPE html>
                <html lang="{culture.TwoLetterISOLanguageName}">
                <body style="margin:0;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#1f1f24;background:#ffffff">
                  <p style="margin:0 0 16px">{Html(Text("Intro"))}</p>
                  <p style="margin:0 0 24px;font-size:32px;font-weight:bold;letter-spacing:6px">{code}</p>
                  <p style="margin:0 0 8px">{Html(Text("LinkIntro"))}</p>
                  <p style="margin:0 0 24px"><a href="{Html(link)}" style="color:#8a2c5f">{Html(Text("LinkLabel"))}</a></p>
                  <p style="margin:0 0 8px;color:#5b5b66">{Html(validity)}</p>
                  <p style="margin:0 0 24px;color:#5b5b66">{Html(Text("Ignore"))}</p>
                  <p style="margin:0;color:#5b5b66">{Html(Text("Signature"))}</p>
                </body>
                </html>
                """
        }.ToMessageBody();

        try
        {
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
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            // Never the address, code or link in the log.
            logger.LogError(exception, "The sign-in email could not be sent through {Host}:{Port}.", settings.Host, settings.Port);
            throw;
        }
    }

    private static string Html(string value) => WebUtility.HtmlEncode(value);
}
