using EventPlatform.Api.Errors;
using EventPlatform.Api.Security;
using EventPlatform.Application.Features.Admin;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.Api.Controllers.Admin;

[ApiController]
[Authorize(Policy = ApiAuthorization.Admin)]
[Route("api/admin/venues")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
public sealed class AdminVenuesController(AdminService admin) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AdminVenueSummary>>> List(CancellationToken cancellationToken) =>
        Ok(await admin.ListVenuesAsync(cancellationToken));

    // No Location header: the admin is not a member of the new venue, so /api/venues/{id} would return 404.
    [HttpPost]
    [ProducesResponseType<CreatedVenue>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<CreatedVenue>> Create(CreateVenueRequest request, CancellationToken cancellationToken)
    {
        var result = await admin.CreateVenueAsync(request.Name, request.City, request.OwnerUserId, cancellationToken);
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
        (await admin.UpdateVenueAsync(venueId, request.Name, request.City, cancellationToken)).ToActionResult(this);

    [HttpPut("{venueId:guid}/active")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AdminVenueDetail>> SetActive(
        Guid venueId, SetActiveRequest request, CancellationToken cancellationToken) =>
        (await admin.SetVenueActiveAsync(venueId, request.IsActive!.Value, cancellationToken)).ToActionResult(this);

    // Adds the account as a member or changes its role.
    [HttpPut("{venueId:guid}/members/{userId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AdminVenueDetail>> SetMember(
        Guid venueId, Guid userId, SetVenueMemberRequest request, CancellationToken cancellationToken) =>
        (await admin.SetVenueMemberAsync(venueId, userId, request.Role!.Value, cancellationToken)).ToActionResult(this);

    [HttpDelete("{venueId:guid}/members/{userId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AdminVenueDetail>> RemoveMember(Guid venueId, Guid userId, CancellationToken cancellationToken) =>
        (await admin.RemoveVenueMemberAsync(venueId, userId, cancellationToken)).ToActionResult(this);
}
