using EventPlatform.Api.Errors;
using EventPlatform.Api.Security;
using EventPlatform.Application.Features.Venues;
using EventPlatform.Application.Results;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.Api.Controllers.Venues;

[ApiController]
[Authorize]
[Route("api/venues")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class VenuesController(VenueService venues, VenueAccess access, CurrentAccount account, IAuthorizationService authorization)
    : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<VenueSummary>>> List(CancellationToken cancellationToken)
    {
        var result = await venues.ListAsync(account.Id, cancellationToken);
        return Ok(result);
    }

    [HttpGet("{venueId:guid}")]
    public async Task<ActionResult<VenueSummary>> Get(Guid venueId, CancellationToken cancellationToken)
    {
        var result = await venues.GetAsync(account.Id, venueId, cancellationToken);
        if (result.IsSuccess && !(await authorization.AuthorizeAsync(User, result.Value, ApiAuthorization.ReadVenue)).Succeeded)
            return ApiProblems.ToActionResult(HttpContext, AppErrors.NotFound);

        return result.ToActionResult(this);
    }

    // The profile organizers see (VEN-01): the team reads it, owners change it.
    [HttpGet("{venueId:guid}/profile")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<VenueProfile>> GetProfile(Guid venueId, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ReadVenue, cancellationToken) ??
        (await venues.GetProfileAsync(venueId, cancellationToken)).ToActionResult(this);

    [HttpPut("{venueId:guid}/profile")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<VenueProfile>> UpdateProfile(Guid venueId, VenueProfileRequest request, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await venues.UpdateProfileAsync(venueId, request.Address, request.Phone, request.Email, request.Description,
            request.ArrivalInfo, cancellationToken)).ToActionResult(this);
}
