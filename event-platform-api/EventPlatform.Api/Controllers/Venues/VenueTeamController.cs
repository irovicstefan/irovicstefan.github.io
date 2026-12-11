using System.Globalization;
using EventPlatform.Api.Errors;
using EventPlatform.Api.Security;
using EventPlatform.Application.Features.Teams;
using EventPlatform.Application.Features.Venues;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.Api.Controllers.Venues;

// The venue team for its owners (plan 8.2 VEN-12, 16.9): members, invitations by email, roles.
// Coordinators get 403, except for leaving the team. The venue keeps at least one active owner
// (409 VENUE_LAST_OWNER); members and pending invitations share the venue's seats (409 TEAM_LIMIT_REACHED).
[ApiController]
[Authorize]
[Route("api/venues/{venueId:guid}")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
public sealed class VenueTeamController(VenueAccess access, VenueTeamService team, CurrentAccount account) : ControllerBase
{
    [HttpGet("team")]
    public async Task<ActionResult<Team<VenueRole>>> Get(Guid venueId, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await team.GetAsync(venueId, cancellationToken)).ToActionResult(this);

    // Emails the invitation in the caller's language; a pending one to the same address is replaced, so
    // this also sends it again. The token is returned only here. 409 TEAM_MEMBER_EXISTS, 429 INVITATION_DAILY_LIMIT.
    [HttpPost("invitations")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests)]
    public async Task<ActionResult<TeamInvitationLink<VenueRole>>> Invite(Guid venueId, VenueTeamRequest request, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await team.InviteAsync(venueId, request.Email, request.Role!.Value, account.Id, CultureInfo.CurrentUICulture, cancellationToken))
            .ToActionResult(this);

    [HttpDelete("invitations/{invitationId:guid}")]
    public async Task<ActionResult<Team<VenueRole>>> RevokeInvitation(Guid venueId, Guid invitationId, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await team.RevokeInvitationAsync(venueId, invitationId, cancellationToken)).ToActionResult(this);

    // Changes the role of a member; adding someone goes through an invitation.
    [HttpPut("members/{userId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<Team<VenueRole>>> SetMemberRole(
        Guid venueId, Guid userId, VenueRoleRequest request, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await team.SetMemberRoleAsync(venueId, userId, request.Role!.Value, account.Id, cancellationToken)).ToActionResult(this);

    [HttpDelete("members/{userId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<Team<VenueRole>>> RemoveMember(Guid venueId, Guid userId, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await team.RemoveMemberAsync(venueId, userId, cancellationToken)).ToActionResult(this);

    // The caller leaves the venue team; coordinators too (409 VENUE_LAST_OWNER for the last owner).
    [HttpDelete("membership")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Leave(Guid venueId, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ReadVenue, cancellationToken) ??
        (await team.LeaveAsync(venueId, account.Id, cancellationToken)).ToActionResult(this);
}
