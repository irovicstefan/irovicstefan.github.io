using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Events;

namespace EventPlatform.Api.Controllers.Events;

// The event's name, edited by its owner in the event portal. The date is agreed with the venue, which
// changes it (plan 19.1).
public sealed record EventNameRequest([Required, StringLength(Event.MaxNameLength)] string Name);
