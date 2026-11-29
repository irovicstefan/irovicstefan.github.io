using EventPlatform.Api.Errors;
using EventPlatform.Api.Security;
using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Results;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.Api.Controllers.Events;

[ApiController]
[Authorize]
[Route("api/events")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class EventsController(EventService events, CurrentAccount account, IAuthorizationService authorization) : ControllerBase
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
        var result = await events.GetAsync(account.Id, eventId, cancellationToken);
        if (result.IsSuccess && !(await authorization.AuthorizeAsync(User, result.Value, ApiAuthorization.ReadEvent)).Succeeded)
            return ApiProblems.ToActionResult(HttpContext, AppErrors.NotFound);

        return result.ToActionResult(this);
    }
}
