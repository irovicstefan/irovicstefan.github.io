using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Events;

namespace EventPlatform.Api.Controllers.Events;

// Name and date of an event: editing it in the venue portal, the admin portal or the event portal.
public sealed record EventDetailsRequest(
    [Required, StringLength(Event.MaxNameLength)] string Name,
    [Required] DateOnly? Date);
