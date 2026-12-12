using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Events;

namespace EventPlatform.Api.Controllers.Venues;

// A new draft. `HallIds` are halls of the venue (one, several or all); without them the venue's only hall
// is used, and a venue with several halls chooses later.
public sealed record CreateVenueEventRequest(
    [Required, StringLength(Event.MaxNameLength)] string Name,
    [Required] DateOnly? Date,
    IReadOnlyList<Guid>? HallIds);
