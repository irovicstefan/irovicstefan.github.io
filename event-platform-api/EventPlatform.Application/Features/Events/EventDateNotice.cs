namespace EventPlatform.Application.Features.Events;

// What the email to the event's owners names when the venue or the admin changes the date of an event
// the organizer already owns (plan 8.3 EVT-09): the event, its venue, the previous and the new date.
// One email per owner address, so the owners do not see each other's addresses.
public sealed record EventDateNotice(
    Guid EventId, string EventName, string VenueName, DateOnly PreviousDate, DateOnly Date, IReadOnlyList<string> OwnerEmails);
