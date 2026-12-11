using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Events;

namespace EventPlatform.Api.Controllers.Admin;

// A draft for a partner venue. `HallId` is a hall of that venue; without it the venue's only hall is used.
public sealed record CreateAdminEventRequest(
    [Required] Guid? VenueId,
    [Required, StringLength(Event.MaxNameLength)] string Name,
    [Required] DateOnly? Date,
    Guid? HallId);
