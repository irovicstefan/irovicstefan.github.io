using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Events;

namespace EventPlatform.Api.Controllers.Events;

// Name and date of an event, edited in the venue and admin portals. After an organizer owns the event
// only the date may change there; the name is theirs (EventNameRequest), so the form leaves it out and
// a name the organizer changed meanwhile does not get in the way. Without a name it stays as it is.
public sealed record EventDetailsRequest(
    [StringLength(Event.MaxNameLength)] string? Name,
    [Required] DateOnly? Date);
