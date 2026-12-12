using EventPlatform.Api.Errors;
using EventPlatform.Api.Security;
using EventPlatform.Application.Features.Seating;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.Api.Controllers.Seating;

// The halls of any venue's event for the platform admin (onboarding and support), as in the venue
// portal (VenueEventLayoutController).
[ApiController]
[Authorize(Policy = ApiAuthorization.Admin)]
[Route("api/admin/events/{eventId:guid}")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
public sealed class AdminEventLayoutController(EventLayoutService layouts, CurrentAccount account) : ControllerBase
{
    [HttpGet("layouts")]
    public async Task<ActionResult<EventLayouts>> List(Guid eventId, CancellationToken cancellationToken) =>
        (await layouts.GetAsync(eventId, null, cancellationToken)).ToActionResult(this);

    [HttpPost("layouts")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<EventLayouts>> AddHall(Guid eventId, EventAddHallRequest request, CancellationToken cancellationToken) =>
        (await layouts.AddHallAsync(eventId, null, request.HallId!.Value, account.Id, cancellationToken)).ToActionResult(this);

    [HttpPut("layouts/{layoutId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<EventLayouts>> Save(
        Guid eventId, Guid layoutId, EventLayoutRequest request, CancellationToken cancellationToken) =>
        (await layouts.SaveAsync(eventId, null, layoutId, request.Version, request.Columns, request.Rows, request.Items, account.Id,
            cancellationToken)).ToActionResult(this);

    [HttpPost("layouts/{layoutId:guid}/retake")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<EventLayouts>> Retake(
        Guid eventId, Guid layoutId, EventRetakeRequest request, CancellationToken cancellationToken) =>
        (await layouts.RetakeAsync(eventId, null, layoutId, request.Version, account.Id, cancellationToken)).ToActionResult(this);

    [HttpDelete("layouts/{layoutId:guid}")]
    public async Task<ActionResult<EventLayouts>> Remove(Guid eventId, Guid layoutId, CancellationToken cancellationToken) =>
        (await layouts.RemoveAsync(eventId, null, layoutId, account.Id, cancellationToken)).ToActionResult(this);

    [HttpPut("tables/{tableId:guid}/unused")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<EventLayouts>> SetTableUnused(
        Guid eventId, Guid tableId, EventTableUnusedRequest request, CancellationToken cancellationToken) =>
        (await layouts.SetTableUnusedAsync(eventId, null, tableId, request.IsUnused!.Value, cancellationToken)).ToActionResult(this);
}
