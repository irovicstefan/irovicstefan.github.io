using System.Globalization;
using System.Net;
using System.Resources;
using EventPlatform.Application.Features.Events;
using Microsoft.Extensions.Logging;
using MimeKit;

namespace EventPlatform.Infrastructure.Auth;

// The notice to an event owner that the venue changed the event's date (plan 8.3 EVT-09): the previous
// and the new date, and a link to the event. Plain text and HTML, in the language of whoever changed the
// date (Resources/EventDateEmail*.resx), laid out like the venue team notice (SmtpVenueMemberMailer).
internal sealed class SmtpEventDateMailer(SmtpTransport transport, ILogger<SmtpEventDateMailer> logger) : IEventDateMailer
{
    private static readonly ResourceManager Texts =
        new("EventPlatform.Infrastructure.Resources.EventDateEmail", typeof(SmtpEventDateMailer).Assembly);

    public async Task SendAsync(EventDateNotice notice, string email, CultureInfo culture, CancellationToken cancellationToken)
    {
        string Text(string name) => Texts.GetString(name, culture) ?? name;
        var link = transport.AppLink($"/events/{notice.EventId}");
        var previous = notice.PreviousDate.ToString("D", culture);
        var date = notice.Date.ToString("D", culture);
        string Intro(Func<string, string> encode) =>
            string.Format(culture, encode(Text("Intro")), encode(notice.VenueName), encode(notice.EventName));
        // Dates on their own lines: a long date may end with a period (sr-Latn).
        string NewDate(Func<string, string> encode) => string.Format(culture, encode(Text("NewDate")), encode(date));
        string PreviousDate(Func<string, string> encode) => string.Format(culture, encode(Text("PreviousDate")), encode(previous));
        var account = string.Format(culture, Text("Account"), email);

        var message = new MimeMessage { Subject = string.Format(culture, Text("Subject"), notice.EventName) };
        message.To.Add(MailboxAddress.Parse(email));
        message.Body = new BodyBuilder
        {
            TextBody = $"{Intro(text => text)}\n\n{NewDate(text => text)}\n{PreviousDate(text => text)}\n\n{Text("Check")}\n\n{Text("LinkIntro")}\n{link}\n\n{account}\n\n{Text("Unexpected")}\n\n{Text("Signature")}\n",
            HtmlBody = $"""
                <!DOCTYPE html>
                <html lang="{culture.TwoLetterISOLanguageName}">
                <body style="margin:0;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#1f1f24;background:#ffffff">
                  <p style="margin:0 0 16px;font-size:16px;line-height:1.5">{Intro(Html)}</p>
                  <p style="margin:0 0 4px;font-size:20px;line-height:1.4;font-weight:bold">{NewDate(Html)}</p>
                  <p style="margin:0 0 16px;color:#5b5b66">{PreviousDate(Html)}</p>
                  <p style="margin:0 0 24px;font-size:16px;line-height:1.5">{Html(Text("Check"))}</p>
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
            logger.LogError(exception, "The date change notice of event {EventId} could not be sent through {Server}.",
                notice.EventId, transport.Server);
            throw;
        }
    }

    private static string Html(string value) => WebUtility.HtmlEncode(value);
}
