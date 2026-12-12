using EventPlatform.Api.Errors;
using EventPlatform.Api.Security;
using EventPlatform.Application.Features.Seating;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.Api.Controllers.Seating;

// The halls of a venue's event for its team (plan 8.2 VEN-04, 8.5): the team reads them; owners add and
// remove halls, change a hall's scheme, copy the hall's scheme again (newer, or a reset) and mark tables unused. Every answer is
// the event's whole set of halls (EventLayouts).
[ApiController]
[Authorize]
[Route("api/venues/{venueId:guid}/events/{eventId:guid}")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
public sealed class VenueEventLayoutController(VenueAccess access, EventLayoutService layouts, CurrentAccount account) : ControllerBase
{
    // An empty list while the event has no hall.
    [HttpGet("layouts")]
    public async Task<ActionResult<EventLayouts>> List(Guid venueId, Guid eventId, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ReadVenue, cancellationToken) ??
        (await layouts.GetAsync(eventId, venueId, cancellationToken)).ToActionResult(this);

    // Copies the scheme of a hall of the venue into the event (409 EVENT_LAYOUT_CHANGED when the event has it already).
    [HttpPost("layouts")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<EventLayouts>> AddHall(
        Guid venueId, Guid eventId, EventAddHallRequest request, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await layouts.AddHallAsync(eventId, venueId, request.HallId!.Value, account.Id, cancellationToken)).ToActionResult(this);

    // 409 EVENT_LAYOUT_CHANGED when the layout was saved or copied meanwhile.
    [HttpPut("layouts/{layoutId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<EventLayouts>> Save(
        Guid venueId, Guid eventId, Guid layoutId, EventLayoutRequest request, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await layouts.SaveAsync(eventId, venueId, layoutId, request.Version, request.Columns, request.Rows, request.Items, account.Id,
            cancellationToken)).ToActionResult(this);

    // Copies the hall's current scheme again: its newer scheme, or the same one to reset the event's changes
    // to the copy. Keeps the event's choices of the tables that stay (409 EVENT_LAYOUT_CHANGED
    // when the layout changed meanwhile; 404 for a deleted hall).
    [HttpPost("layouts/{layoutId:guid}/retake")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<EventLayouts>> Retake(
        Guid venueId, Guid eventId, Guid layoutId, EventRetakeRequest request, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await layouts.RetakeAsync(eventId, venueId, layoutId, request.Version, account.Id, cancellationToken)).ToActionResult(this);

    // Removes the hall from the event, with its tables and the event's choices.
    [HttpDelete("layouts/{layoutId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<EventLayouts>> Remove(Guid venueId, Guid eventId, Guid layoutId, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await layouts.RemoveAsync(eventId, venueId, layoutId, account.Id, cancellationToken)).ToActionResult(this);

    [HttpPut("tables/{tableId:guid}/unused")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<EventLayouts>> SetTableUnused(
        Guid venueId, Guid eventId, Guid tableId, EventTableUnusedRequest request, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await layouts.SetTableUnusedAsync(eventId, venueId, tableId, request.IsUnused!.Value, cancellationToken)).ToActionResult(this);
}
