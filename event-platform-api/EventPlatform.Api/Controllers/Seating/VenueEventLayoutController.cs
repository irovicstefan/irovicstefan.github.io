using EventPlatform.Api.Errors;
using EventPlatform.Api.Security;
using EventPlatform.Application.Features.Seating;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.Api.Controllers.Seating;

// The layout of a venue's event for its team (plan 8.2 VEN-04, 8.5): the team reads it; owners choose
// the hall, change the scheme and mark tables unused. 404 also for an event without a layout yet.
[ApiController]
[Authorize]
[Route("api/venues/{venueId:guid}/events/{eventId:guid}/layout")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
public sealed class VenueEventLayoutController(VenueAccess access, EventLayoutService layouts, CurrentAccount account) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<EventLayoutDetail>> Get(Guid venueId, Guid eventId, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ReadVenue, cancellationToken) ??
        (await layouts.GetAsync(eventId, venueId, cancellationToken)).ToActionResult(this);

    // Copies the scheme of a hall of the venue: the first choice, another hall, or the same hall again
    // after its scheme changed (409 EVENT_LAYOUT_CHANGED when the layout changed meanwhile).
    [HttpPut("hall")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<EventLayoutDetail>> CopyHall(
        Guid venueId, Guid eventId, EventHallRequest request, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await layouts.CopyHallAsync(eventId, venueId, request.HallId!.Value, request.Version, account.Id, cancellationToken))
            .ToActionResult(this);

    // 409 EVENT_LAYOUT_CHANGED when the layout was saved or copied meanwhile.
    [HttpPut]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<EventLayoutDetail>> Save(
        Guid venueId, Guid eventId, EventLayoutRequest request, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await layouts.SaveAsync(eventId, venueId, request.Version, request.Columns, request.Rows, request.Items, account.Id,
            cancellationToken)).ToActionResult(this);

    [HttpPut("tables/{tableId:guid}/unused")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<EventLayoutDetail>> SetTableUnused(
        Guid venueId, Guid eventId, Guid tableId, EventTableUnusedRequest request, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await layouts.SetTableUnusedAsync(eventId, venueId, tableId, request.IsUnused!.Value, cancellationToken)).ToActionResult(this);
}
