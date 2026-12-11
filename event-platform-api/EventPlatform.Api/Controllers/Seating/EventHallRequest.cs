using System.ComponentModel.DataAnnotations;

namespace EventPlatform.Api.Controllers.Seating;

// The hall whose scheme the event copies. `Version` is the layout version the caller loaded, missing
// when the event has no layout yet; a layout changed meanwhile makes the copy fail with 409
// EVENT_LAYOUT_CHANGED.
public sealed record EventHallRequest(
    [Required] Guid? HallId,
    [Range(1, int.MaxValue)] int? Version);
