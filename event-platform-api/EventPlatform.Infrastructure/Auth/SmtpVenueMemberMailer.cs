using System.Globalization;
using System.Net;
using System.Resources;
using EventPlatform.Application.Features.Venues;
using Microsoft.Extensions.Logging;
using MimeKit;

namespace EventPlatform.Infrastructure.Auth;

// The notice to an account the platform admin added to a venue team (plan 16.9): who added it, to which
// venue and with which role, and a link to the venue portal (no token: there is nothing to accept).
// Plain text and HTML, in the admin's language (Resources/VenueMemberEmail*.resx), laid out like the
// invitation email (SmtpInvitationMailer).
internal sealed class SmtpVenueMemberMailer(SmtpTransport transport, ILogger<SmtpVenueMemberMailer> logger) : IVenueMemberMailer
{
    private static readonly ResourceManager Texts =
        new("EventPlatform.Infrastructure.Resources.VenueMemberEmail", typeof(SmtpVenueMemberMailer).Assembly);

    public async Task SendAsync(VenueMemberNotice notice, CultureInfo culture, CancellationToken cancellationToken)
    {
        string Text(string name) => Texts.GetString(name, culture) ?? name;
        var link = transport.AppLink($"/venues/{notice.VenueId}");
        var role = Text($"Role_{notice.Role}");
        string Intro(Func<string, string> encode) =>
            string.Format(culture, encode(Text("Intro")), encode(notice.AddedByName), encode(notice.VenueName), encode(role));
        var account = string.Format(culture, Text("Account"), notice.Email);

        var message = new MimeMessage { Subject = string.Format(culture, Text("Subject"), notice.VenueName) };
        message.To.Add(MailboxAddress.Parse(notice.Email));
        message.Body = new BodyBuilder
        {
            TextBody = $"{Intro(text => text)}\n\n{Text("LinkIntro")}\n{link}\n\n{account}\n\n{Text("Unexpected")}\n\n{Text("Signature")}\n",
            HtmlBody = $"""
                <!DOCTYPE html>
                <html lang="{culture.TwoLetterISOLanguageName}">
                <body style="margin:0;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#1f1f24;background:#ffffff">
                  <p style="margin:0 0 24px;font-size:16px;line-height:1.5">{Intro(Html)}</p>
                  <p style="margin:0 0 24px"><a href="{Html(link)}" style="display:inline-block;padding:10px 20px;border-radius:8px;background:#8a2c5f;color:#ffffff;text-decoration:none;font-weight:bold">{Html(Text("LinkLabel"))}</a></p>
                  <p style="margin:0 0 8px;color:#5b5b66">{Html(account)}</p>
                  <p style="margin:0 0 24px;color:#5b5b66">{Html(Text("Unexpected"))}</p>
                  <p style="margin:0;color:#5b5b66">{Html(Text("Signature"))}</p>
                </body>
                </html>
                """
        }.ToMessageBody();

        try
        {
            await transport.SendAsync(message, cancellationToken);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            // Never the address in the log.
            logger.LogError(exception, "The notice to a new member of venue {VenueId} could not be sent through {Server}.",
                notice.VenueId, transport.Server);
            throw;
        }
    }

    private static string Html(string value) => WebUtility.HtmlEncode(value);
}
