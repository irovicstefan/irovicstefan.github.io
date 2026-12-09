using System.Globalization;
using System.Net;
using System.Resources;
using EventPlatform.Application.Features.Invitations;
using Microsoft.Extensions.Logging;
using MimeKit;

namespace EventPlatform.Infrastructure.Auth;

// The invitation email (plan 16.9): who invites, to what and with which role, and a link to
// /invite/:token. Plain text and HTML, in the sender's language (Resources/InvitationEmail*.resx).
// The sender cannot add text of their own; names are encoded in the HTML version.
internal sealed class SmtpInvitationMailer(SmtpTransport transport, ILogger<SmtpInvitationMailer> logger) : IInvitationMailer
{
    private static readonly ResourceManager Texts =
        new("EventPlatform.Infrastructure.Resources.InvitationEmail", typeof(SmtpInvitationMailer).Assembly);

    public async Task SendAsync(InvitationDetails details, string token, CultureInfo culture, CancellationToken cancellationToken)
    {
        string Text(string name) => Texts.GetString(name, culture) ?? name;
        var invitation = details.Invitation;
        var link = transport.AppLink($"/invite/{Uri.EscapeDataString(token)}");
        var date = details.EventDate?.ToString("D", culture) ?? "";
        var role = invitation switch
        {
            { EventRole: { } eventRole } => Text($"EventRole_{eventRole}"),
            { VenueRole: { } venueRole } => Text($"VenueRole_{venueRole}"),
            _ => ""
        };

        // The handover comes from the event's venue; every other invitation from a person in a team.
        var (kind, inviter, target) = invitation.Kind switch
        {
            InvitationKind.EventHandover => ("Handover", details.VenueName ?? details.CreatedByName, details.EventName ?? ""),
            InvitationKind.EventTeam => ("EventTeam", details.CreatedByName, details.EventName ?? ""),
            _ => ("VenueTeam", details.CreatedByName, details.VenueName ?? "")
        };
        string Intro(Func<string, string> encode) =>
            string.Format(culture, encode(Text($"Intro_{kind}")), encode(inviter), encode(target), encode(date), encode(role));

        var account = string.Format(culture, Text("Account"), invitation.Email);
        var validity = string.Format(culture, Text("Validity"), ((int)Invitation.Lifetime.TotalDays).ToString(culture));

        var message = new MimeMessage { Subject = string.Format(culture, Text($"Subject_{kind}"), inviter, target) };
        message.To.Add(MailboxAddress.Parse(invitation.Email));
        message.Body = new BodyBuilder
        {
            TextBody = $"{Intro(text => text)}\n\n{Text("LinkIntro")}\n{link}\n\n{account}\n\n{validity}\n\n{Text("Ignore")}\n\n{Text("Signature")}\n",
            HtmlBody = $"""
                <!DOCTYPE html>
                <html lang="{culture.TwoLetterISOLanguageName}">
                <body style="margin:0;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#1f1f24;background:#ffffff">
                  <p style="margin:0 0 24px;font-size:16px;line-height:1.5">{Intro(Html)}</p>
                  <p style="margin:0 0 24px"><a href="{Html(link)}" style="display:inline-block;padding:10px 20px;border-radius:8px;background:#8a2c5f;color:#ffffff;text-decoration:none;font-weight:bold">{Html(Text("LinkLabel"))}</a></p>
                  <p style="margin:0 0 8px;color:#5b5b66">{Html(account)}</p>
                  <p style="margin:0 0 8px;color:#5b5b66">{Html(validity)}</p>
                  <p style="margin:0 0 24px;color:#5b5b66">{Html(Text("Ignore"))}</p>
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
            // Never the address or the link in the log.
            logger.LogError(exception, "The invitation email {InvitationId} could not be sent through {Server}.", invitation.Id, transport.Server);
            throw;
        }
    }

    private static string Html(string value) => WebUtility.HtmlEncode(value);
}
