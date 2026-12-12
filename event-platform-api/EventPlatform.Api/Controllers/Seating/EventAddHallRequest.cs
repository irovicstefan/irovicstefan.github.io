using System.ComponentModel.DataAnnotations;

namespace EventPlatform.Api.Controllers.Seating;

// A hall of the event's venue to give to the event; 409 EVENT_LAYOUT_CHANGED when the event has it already.
public sealed record EventAddHallRequest([Required] Guid? HallId);
