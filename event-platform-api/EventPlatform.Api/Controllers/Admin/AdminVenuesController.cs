using System.Globalization;
using EventPlatform.Api.Errors;
using EventPlatform.Api.Security;
using EventPlatform.Api.Controllers.Venues;
using EventPlatform.Application.Features.Admin;
using EventPlatform.Application.Features.Teams;
using EventPlatform.Application.Features.Venues;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.Api.Controllers.Admin;

[ApiController]
[Authorize(Policy = ApiAuthorization.Admin)]
[Route("api/admin/venues")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
public sealed class AdminVenuesController(AdminService admin, VenueTeamService team, CurrentAccount account) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AdminVenueSummary>>> List(CancellationToken cancellationToken) =>
        Ok(await admin.ListVenuesAsync(cancellationToken));

    // No Location header: the admin is not a member of the new venue, so /api/venues/{id} would return 404.
    // The owner's account joins at once, or the address gets an owner invitation (409 VENUE_MEMBER_UNAVAILABLE
    // for a deactivated account, 429 INVITATION_DAILY_LIMIT).
    [HttpPost]
    [ProducesResponseType<CreatedVenue>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests)]
    public async Task<ActionResult<CreatedVenue>> Create(CreateVenueRequest request, CancellationToken cancellationToken)
    {
        var result = await admin.CreateVenueAsync(
            request.Name, request.City, request.OwnerEmail, account.Id, CultureInfo.CurrentUICulture, cancellationToken);
        return result.IsSuccess
            ? StatusCode(StatusCodes.Status201Created, result.Value)
            : ApiProblems.ToActionResult(HttpContext, result.Error);
    }

    [HttpGet("{venueId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AdminVenueDetail>> Get(Guid venueId, CancellationToken cancellationToken) =>
        (await admin.GetVenueAsync(venueId, cancellationToken)).ToActionResult(this);

    [HttpPut("{venueId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AdminVenueDetail>> Update(
        Guid venueId, UpdateVenueRequest request, CancellationToken cancellationToken) =>
        (await admin.UpdateVenueAsync(venueId, request.Name, request.City,
            VenueProfileDetails.TryNormalize(request.Address, request.Phone, request.Email, request.Description, request.ArrivalInfo),
            cancellationToken)).ToActionResult(this);

    // Soft delete of a venue without events (409 VENUE_HAS_EVENTS); a venue with events is deactivated instead.
    [HttpDelete("{venueId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult> Delete(Guid venueId, CancellationToken cancellationToken) =>
        (await admin.DeleteVenueAsync(venueId, account.Id, cancellationToken)).ToActionResult(this);

    [HttpPut("{venueId:guid}/active")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AdminVenueDetail>> SetActive(
        Guid venueId, SetActiveRequest request, CancellationToken cancellationToken) =>
        (await admin.SetVenueActiveAsync(venueId, request.IsActive!.Value, cancellationToken)).ToActionResult(this);

    // The venue team, as in the venue portal (VenueTeamController), except that the admin adds by email.
    [HttpGet("{venueId:guid}/team")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<Team<VenueRole>>> GetTeam(Guid venueId, CancellationToken cancellationToken) =>
        (await team.GetAsync(venueId, cancellationToken)).ToActionResult(this);

    // An account with this address joins at once and is notified; any other address gets an invitation,
    // which replaces a pending one to the same address (also to send it again). 409 VENUE_MEMBER_UNAVAILABLE
    // (deactivated account), VENUE_UNAVAILABLE (invitation into a deactivated venue), TEAM_LIMIT_REACHED or
    // TEAM_MEMBER_EXISTS; 429 INVITATION_DAILY_LIMIT.
    [HttpPost("{venueId:guid}/team")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests)]
    public async Task<ActionResult<VenueTeamAddition>> Add(Guid venueId, VenueTeamRequest request, CancellationToken cancellationToken) =>
        (await team.AddAsync(venueId, request.Email, request.Role!.Value, account.Id, CultureInfo.CurrentUICulture, cancellationToken))
            .ToActionResult(this);

    [HttpDelete("{venueId:guid}/invitations/{invitationId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<Team<VenueRole>>> RevokeInvitation(Guid venueId, Guid invitationId, CancellationToken cancellationToken) =>
        (await team.RevokeInvitationAsync(venueId, invitationId, cancellationToken)).ToActionResult(this);

    [HttpPut("{venueId:guid}/members/{userId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<Team<VenueRole>>> SetMemberRole(
        Guid venueId, Guid userId, VenueRoleRequest request, CancellationToken cancellationToken) =>
        (await team.SetMemberRoleAsync(venueId, userId, request.Role!.Value, cancellationToken)).ToActionResult(this);

    [HttpDelete("{venueId:guid}/members/{userId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<Team<VenueRole>>> RemoveMember(Guid venueId, Guid userId, CancellationToken cancellationToken) =>
        (await team.RemoveMemberAsync(venueId, userId, cancellationToken)).ToActionResult(this);
}
