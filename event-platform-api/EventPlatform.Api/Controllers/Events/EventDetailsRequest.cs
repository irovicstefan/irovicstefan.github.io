using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Events;

namespace EventPlatform.Api.Controllers.Events;

// Name and date of an event: creating a draft in the venue portal and editing it there, in the
// admin portal or in the event portal.
public sealed record EventDetailsRequest(
    [Required, StringLength(Event.MaxNameLength)] string Name,
    [Required] DateOnly? Date);
