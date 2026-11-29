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
public sealed class VenuesController(VenueService venues, CurrentAccount account, IAuthorizationService authorization) : ControllerBase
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
}
