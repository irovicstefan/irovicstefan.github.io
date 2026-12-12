using System.Globalization;
using EventPlatform.Api.Errors;
using EventPlatform.Api.Controllers.Events;
using EventPlatform.Api.Security;
using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Guests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.Api.Controllers.Admin;

// Event drafts of all partner venues (plan 5.2, 8.3 EVT-01): the admin picks the venue. Like the
// venue's team, the admin sees only the basics; event content needs an event membership.
[ApiController]
[Authorize(Policy = ApiAuthorization.Admin)]
[Route("api/admin/events")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
public sealed class AdminEventsController(VenueEventService events, GuestService guests, CurrentAccount account) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<VenueEvent>>> List(CancellationToken cancellationToken) =>
        Ok(await events.ListAsync(null, cancellationToken));

    [HttpPost]
    [ProducesResponseType<VenueEvent>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<VenueEvent>> Create(CreateAdminEventRequest request, CancellationToken cancellationToken)
    {
        var result = await events.CreateAsync(request.VenueId!.Value, request.Name, request.Date!.Value, request.HallIds, account.Id, cancellationToken);
        return result.IsSuccess
            ? CreatedAtAction(nameof(Get), new { eventId = result.Value.Id }, result.Value)
            : ApiProblems.ToActionResult(HttpContext, result.Error);
    }

    [HttpGet("{eventId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<VenueEvent>> Get(Guid eventId, CancellationToken cancellationToken) =>
        (await events.GetAsync(eventId, null, cancellationToken)).ToActionResult(this);

    // Only the totals of the guest list, as the venue sees them (plan 8.2): the guest list is the organizer's data.
    [HttpGet("{eventId:guid}/guest-counts")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<GuestTotals>> GetGuestCounts(Guid eventId, CancellationToken cancellationToken) =>
        (await guests.GetTotalsAsync(eventId, null, cancellationToken)).ToActionResult(this);

    // The name and the date, also once an organizer owns the event.
    [HttpPut("{eventId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<VenueEvent>> Update(Guid eventId, EventDetailsRequest request, CancellationToken cancellationToken) =>
        (await events.UpdateAsync(eventId, null, request.Name, request.Date!.Value, cancellationToken)).ToActionResult(this);

    // Soft delete of any event, also one an organizer owns (support and clean-up); its members lose access.
    [HttpDelete("{eventId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult> Delete(Guid eventId, CancellationToken cancellationToken) =>
        (await events.DeleteAsync(eventId, null, account.Id, cancellationToken)).ToActionResult(this);

    // Emails the organizer; a new invitation replaces the pending one, so this also sends it again
    // (409 VENUE_UNAVAILABLE for a deactivated venue). The token is returned only here.
    [HttpPost("{eventId:guid}/owner-invitation")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<OwnerInvitationLink>> IssueOwnerInvitation(
        Guid eventId, OwnerInvitationRequest request, CancellationToken cancellationToken) =>
        (await events.IssueOwnerInvitationAsync(eventId, null, request.Email, account.Id, CultureInfo.CurrentUICulture, cancellationToken))
            .ToActionResult(this);

    [HttpDelete("{eventId:guid}/owner-invitation")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<VenueEvent>> RevokeOwnerInvitation(Guid eventId, CancellationToken cancellationToken) =>
        (await events.RevokeOwnerInvitationAsync(eventId, null, cancellationToken)).ToActionResult(this);
}
