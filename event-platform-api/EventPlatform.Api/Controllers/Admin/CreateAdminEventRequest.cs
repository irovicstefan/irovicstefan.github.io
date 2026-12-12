using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Events;

namespace EventPlatform.Api.Controllers.Admin;

// A draft for a partner venue. `HallIds` are halls of that venue; without them the venue's only hall is used.
public sealed record CreateAdminEventRequest(
    [Required] Guid? VenueId,
    [Required, StringLength(Event.MaxNameLength)] string Name,
    [Required] DateOnly? Date,
    IReadOnlyList<Guid>? HallIds);
