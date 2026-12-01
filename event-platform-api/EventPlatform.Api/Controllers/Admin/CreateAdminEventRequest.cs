using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Events;

namespace EventPlatform.Api.Controllers.Admin;

public sealed record CreateAdminEventRequest(
    [Required] Guid? VenueId,
    [Required, StringLength(Event.MaxNameLength)] string Name,
    [Required] DateOnly? Date);
