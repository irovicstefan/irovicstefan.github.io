using System.Globalization;
using EventPlatform.Api.Controllers.Events;
using EventPlatform.Api.Errors;
using EventPlatform.Api.Security;
using EventPlatform.Application.Features.Events;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.Api.Controllers.Venues;

// Events of one venue for its team (plan 8.2 VEN-02, VEN-03): owners and coordinators see them,
// owners create, edit and delete drafts and invite organizers.
[ApiController]
[Authorize]
[Route("api/venues/{venueId:guid}/events")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
public sealed class VenueEventsController(VenueAccess access, VenueEventService events, CurrentAccount account) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<VenueEvent>>> List(Guid venueId, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ReadVenue, cancellationToken) ??
        Ok(await events.ListAsync(venueId, cancellationToken));

    [HttpPost]
    [ProducesResponseType<VenueEvent>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<VenueEvent>> Create(Guid venueId, CreateVenueEventRequest request, CancellationToken cancellationToken)
    {
        if (await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) is { } denied)
            return denied;

        var result = await events.CreateAsync(venueId, request.Name, request.Date!.Value, request.HallIds, account.Id, cancellationToken);
        return result.IsSuccess
            ? CreatedAtAction(nameof(Get), new { venueId, eventId = result.Value.Id }, result.Value)
            : ApiProblems.ToActionResult(HttpContext, result.Error);
    }

    [HttpGet("{eventId:guid}")]
    public async Task<ActionResult<VenueEvent>> Get(Guid venueId, Guid eventId, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ReadVenue, cancellationToken) ??
        (await events.GetAsync(eventId, venueId, cancellationToken)).ToActionResult(this);

    // The date always (it is agreed with the venue); the name only while no organizer owns the event
    // (409 EVENT_HAS_OWNER when it changes).
    [HttpPut("{eventId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<VenueEvent>> Update(
        Guid venueId, Guid eventId, EventDetailsRequest request, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await events.UpdateAsync(eventId, venueId, request.Name, request.Date!.Value, CultureInfo.CurrentUICulture, cancellationToken)).ToActionResult(this);

    // Soft delete, also of an event the organizer already owns (plan 19.1); its members lose access.
    [HttpDelete("{eventId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult> Delete(Guid venueId, Guid eventId, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await events.DeleteAsync(eventId, venueId, account.Id, cancellationToken)).ToActionResult(this);

    // Emails the organizer; a new invitation replaces the pending one, so this also sends it again.
    // The token is returned only here.
    [HttpPost("{eventId:guid}/owner-invitation")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<OwnerInvitationLink>> IssueOwnerInvitation(
        Guid venueId, Guid eventId, OwnerInvitationRequest request, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await events.IssueOwnerInvitationAsync(eventId, venueId, request.Email, account.Id, CultureInfo.CurrentUICulture, cancellationToken))
            .ToActionResult(this);

    [HttpDelete("{eventId:guid}/owner-invitation")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<VenueEvent>> RevokeOwnerInvitation(Guid venueId, Guid eventId, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await events.RevokeOwnerInvitationAsync(eventId, venueId, cancellationToken)).ToActionResult(this);
}
