using System.Globalization;
using EventPlatform.Api.Controllers.Seating;
using EventPlatform.Api.Errors;
using EventPlatform.Api.Security;
using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Seating;
using EventPlatform.Application.Features.Teams;
using EventPlatform.Application.Features.Venues;
using EventPlatform.Application.Results;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.Api.Controllers.Events;

// The event portal for the event's members; the owner renames and deletes the event (EVT-09; the date
// is agreed with the venue, which changes it)
// and manages its collaborators (EVT-03); owners and editors prepare the seating plan (plan 8.5).
[ApiController]
[Authorize]
[Route("api/events")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
public sealed class EventsController(
    EventService events, EventTeamService team, VenueService venues, EventLayoutService layouts, CurrentAccount account,
    IAuthorizationService authorization)
    : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<EventSummary>>> List(CancellationToken cancellationToken)
    {
        var result = await events.ListAsync(account.Id, cancellationToken);
        return Ok(result);
    }

    [HttpGet("{eventId:guid}")]
    public async Task<ActionResult<EventSummary>> Get(Guid eventId, CancellationToken cancellationToken)
    {
        var (denied, item) = await AuthorizeEventAsync(eventId, ApiAuthorization.ReadEvent, cancellationToken);
        return denied ?? Ok(item);
    }

    [HttpPut("{eventId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<EventSummary>> Update(Guid eventId, EventNameRequest request, CancellationToken cancellationToken) =>
        (await AuthorizeEventAsync(eventId, ApiAuthorization.ManageEvent, cancellationToken)).Denied ??
        (await events.RenameAsync(account.Id, eventId, request.Name, cancellationToken)).ToActionResult(this);

    // Soft delete: the event disappears for its members and the venue; the record stays.
    [HttpDelete("{eventId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult> Delete(Guid eventId, CancellationToken cancellationToken) =>
        (await AuthorizeEventAsync(eventId, ApiAuthorization.ManageEvent, cancellationToken)).Denied ??
        (await events.DeleteAsync(eventId, account.Id, cancellationToken)).ToActionResult(this);

    // Where the event takes place (VEN-01), for every member. 404 also for an event without a venue.
    [HttpGet("{eventId:guid}/venue")]
    public async Task<ActionResult<VenueProfile>> GetVenue(Guid eventId, CancellationToken cancellationToken) =>
        (await AuthorizeEventAsync(eventId, ApiAuthorization.ReadEvent, cancellationToken)).Denied ??
        (await venues.GetEventVenueAsync(eventId, cancellationToken)).ToActionResult(this);

    // The venue's halls for this event, each as the event's own copy, for every member; an empty list
    // before the venue gives the event a hall (404 for an event without a venue).
    [HttpGet("{eventId:guid}/layouts")]
    public async Task<ActionResult<EventLayouts>> GetLayouts(Guid eventId, CancellationToken cancellationToken) =>
        (await AuthorizeEventAsync(eventId, ApiAuthorization.ReadEvent, cancellationToken)).Denied ??
        (await layouts.GetAsync(eventId, null, cancellationToken)).ToActionResult(this);

    // "We do not use this table", and back. The venue changes the tables themselves.
    [HttpPut("{eventId:guid}/tables/{tableId:guid}/unused")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<EventLayouts>> SetTableUnused(
        Guid eventId, Guid tableId, EventTableUnusedRequest request, CancellationToken cancellationToken) =>
        (await AuthorizeEventAsync(eventId, ApiAuthorization.EditEvent, cancellationToken)).Denied ??
        (await layouts.SetTableUnusedAsync(eventId, null, tableId, request.IsUnused!.Value, cancellationToken)).ToActionResult(this);

    // A name of the table for this event only (e.g. "Photographers and band"); the hall keeps its label.
    [HttpPut("{eventId:guid}/tables/{tableId:guid}/name")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<EventLayouts>> SetTableName(
        Guid eventId, Guid tableId, EventTableNameRequest request, CancellationToken cancellationToken) =>
        (await AuthorizeEventAsync(eventId, ApiAuthorization.EditEvent, cancellationToken)).Denied ??
        (await layouts.SetTableNameAsync(eventId, tableId, request.Name, cancellationToken)).ToActionResult(this);

    // Members and pending collaborator invitations, for the owners only (names and emails).
    [HttpGet("{eventId:guid}/team")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<Team<EventRole>>> GetTeam(Guid eventId, CancellationToken cancellationToken) =>
        (await AuthorizeEventAsync(eventId, ApiAuthorization.ManageEvent, cancellationToken)).Denied ??
        (await team.GetAsync(eventId, cancellationToken)).ToActionResult(this);

    // An emailed, single-use invitation for another owner, an editor or a viewer; several may be pending,
    // one per address (a new one to the same address replaces it, so this also sends it again). The token
    // is returned only here. 409 TEAM_LIMIT_REACHED when every seat is taken, TEAM_MEMBER_EXISTS for a
    // member's address; 429 INVITATION_DAILY_LIMIT.
    [HttpPost("{eventId:guid}/invitations")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests)]
    public async Task<ActionResult<TeamInvitationLink<EventRole>>> Invite(Guid eventId, EventInvitationRequest request, CancellationToken cancellationToken) =>
        (await AuthorizeEventAsync(eventId, ApiAuthorization.ManageEvent, cancellationToken)).Denied ??
        (await team.InviteAsync(eventId, request.Email, request.Role!.Value, account.Id, CultureInfo.CurrentUICulture, cancellationToken))
            .ToActionResult(this);

    [HttpDelete("{eventId:guid}/invitations/{invitationId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<Team<EventRole>>> RevokeInvitation(Guid eventId, Guid invitationId, CancellationToken cancellationToken) =>
        (await AuthorizeEventAsync(eventId, ApiAuthorization.ManageEvent, cancellationToken)).Denied ??
        (await team.RevokeInvitationAsync(eventId, invitationId, cancellationToken)).ToActionResult(this);

    // The event keeps at least one active owner (409 EVENT_LAST_OWNER).
    [HttpPut("{eventId:guid}/members/{userId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<Team<EventRole>>> SetMemberRole(
        Guid eventId, Guid userId, EventRoleRequest request, CancellationToken cancellationToken) =>
        (await AuthorizeEventAsync(eventId, ApiAuthorization.ManageEvent, cancellationToken)).Denied ??
        (await team.SetMemberRoleAsync(eventId, userId, request.Role!.Value, account.Id, cancellationToken)).ToActionResult(this);

    // Deactivates the membership (409 EVENT_LAST_OWNER for the last active owner).
    [HttpDelete("{eventId:guid}/members/{userId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<Team<EventRole>>> RemoveMember(Guid eventId, Guid userId, CancellationToken cancellationToken) =>
        (await AuthorizeEventAsync(eventId, ApiAuthorization.ManageEvent, cancellationToken)).Denied ??
        (await team.RemoveMemberAsync(eventId, userId, cancellationToken)).ToActionResult(this);

    // The caller leaves the event team, in any role (409 EVENT_LAST_OWNER for the last active owner).
    [HttpDelete("{eventId:guid}/membership")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Leave(Guid eventId, CancellationToken cancellationToken) =>
        (await AuthorizeEventAsync(eventId, ApiAuthorization.ReadEvent, cancellationToken)).Denied ??
        (await team.LeaveAsync(eventId, account.Id, cancellationToken)).ToActionResult(this);

    // An event the account is not a member of is reported as not found, so other events are not
    // revealed; a member without the required role gets 403.
    private async Task<(ObjectResult? Denied, EventSummary? Item)> AuthorizeEventAsync(
        Guid eventId, string policy, CancellationToken cancellationToken)
    {
        var item = await events.GetAsync(account.Id, eventId, cancellationToken);
        if (!item.IsSuccess || !(await authorization.AuthorizeAsync(User, item.Value, ApiAuthorization.ReadEvent)).Succeeded)
            return (ApiProblems.ToActionResult(HttpContext, AppErrors.NotFound), null);

        return (await authorization.AuthorizeAsync(User, item.Value, policy)).Succeeded
            ? (null, item.Value)
            : (ApiProblems.ToActionResult(HttpContext, AppErrors.AccessDenied), item.Value);
    }
}
