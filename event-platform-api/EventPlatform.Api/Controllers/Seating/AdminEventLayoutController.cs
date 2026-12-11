using EventPlatform.Api.Errors;
using EventPlatform.Api.Security;
using EventPlatform.Application.Features.Seating;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.Api.Controllers.Seating;

// The layout of any venue's event for the platform admin (onboarding and support), as in the venue
// portal (VenueEventLayoutController). 404 also for an event without a layout yet.
[ApiController]
[Authorize(Policy = ApiAuthorization.Admin)]
[Route("api/admin/events/{eventId:guid}/layout")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
public sealed class AdminEventLayoutController(EventLayoutService layouts, CurrentAccount account) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<EventLayoutDetail>> Get(Guid eventId, CancellationToken cancellationToken) =>
        (await layouts.GetAsync(eventId, null, cancellationToken)).ToActionResult(this);

    [HttpPut("hall")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<EventLayoutDetail>> CopyHall(Guid eventId, EventHallRequest request, CancellationToken cancellationToken) =>
        (await layouts.CopyHallAsync(eventId, null, request.HallId!.Value, request.Version, account.Id, cancellationToken))
            .ToActionResult(this);

    [HttpPut]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<EventLayoutDetail>> Save(Guid eventId, EventLayoutRequest request, CancellationToken cancellationToken) =>
        (await layouts.SaveAsync(eventId, null, request.Version, request.Columns, request.Rows, request.Items, account.Id,
            cancellationToken)).ToActionResult(this);

    [HttpPut("tables/{tableId:guid}/unused")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<EventLayoutDetail>> SetTableUnused(
        Guid eventId, Guid tableId, EventTableUnusedRequest request, CancellationToken cancellationToken) =>
        (await layouts.SetTableUnusedAsync(eventId, null, tableId, request.IsUnused!.Value, cancellationToken)).ToActionResult(this);
}
