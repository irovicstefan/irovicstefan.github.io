using EventPlatform.Api.Errors;
using EventPlatform.Api.Security;
using EventPlatform.Application.Features.Guests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.Api.Controllers.Guests;

// The guest list in the event portal (plan 8.4, P1-09): every member reads it, owners and editors change
// it. Every answer is the whole list with its counts (GuestList); guests of another event are not found.
[ApiController]
[Authorize]
[Route("api/events/{eventId:guid}/guests")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
public sealed class EventGuestsController(EventAccess access, GuestService guests, CurrentAccount account) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<GuestList>> List(Guid eventId, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, eventId, ApiAuthorization.ReadEvent, cancellationToken) ??
        (await guests.GetAsync(eventId, cancellationToken)).ToActionResult(this);

    // 409 GUEST_LIMIT_REACHED when the list is full.
    [HttpPost]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<GuestList>> Create(Guid eventId, GuestRequest request, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, eventId, ApiAuthorization.EditEvent, cancellationToken) ??
        (await guests.CreateAsync(eventId, request.ToDetails(), cancellationToken)).ToActionResult(this);

    [HttpPut("{guestId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<GuestList>> Update(
        Guid eventId, Guid guestId, GuestRequest request, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, eventId, ApiAuthorization.EditEvent, cancellationToken) ??
        (await guests.UpdateAsync(eventId, guestId, request.ToDetails(), cancellationToken)).ToActionResult(this);

    [HttpDelete("{guestId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<GuestList>> Delete(Guid eventId, Guid guestId, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, eventId, ApiAuthorization.EditEvent, cancellationToken) ??
        (await guests.DeleteAsync(eventId, [guestId], account.Id, cancellationToken)).ToActionResult(this);

    // Bulk actions; guests removed meanwhile are skipped.
    [HttpPut("status")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<GuestList>> SetStatus(Guid eventId, GuestStatusRequest request, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, eventId, ApiAuthorization.EditEvent, cancellationToken) ??
        (await guests.SetStatusAsync(eventId, request.GuestIds!, request.Status!.Value, cancellationToken)).ToActionResult(this);

    [HttpPut("meal")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<GuestList>> SetMeal(Guid eventId, GuestMealRequest request, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, eventId, ApiAuthorization.EditEvent, cancellationToken) ??
        (await guests.SetMealAsync(eventId, request.GuestIds!, request.NeedsMeal!.Value, request.Meal!.Value, cancellationToken))
        .ToActionResult(this);

    // 409 TABLE_UNUSED for a table marked unused; 404 for a table that is not one of the event's.
    [HttpPut("table")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<GuestList>> SetTable(Guid eventId, GuestTableRequest request, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, eventId, ApiAuthorization.EditEvent, cancellationToken) ??
        (await guests.SetTableAsync(eventId, request.GuestIds!, request.TableId, cancellationToken)).ToActionResult(this);

    [HttpPost("delete")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<GuestList>> DeleteMany(Guid eventId, GuestIdsRequest request, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, eventId, ApiAuthorization.EditEvent, cancellationToken) ??
        (await guests.DeleteAsync(eventId, request.GuestIds!, account.Id, cancellationToken)).ToActionResult(this);
}
