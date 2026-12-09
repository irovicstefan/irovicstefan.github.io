using EventPlatform.Api.Errors;
using EventPlatform.Api.Security;
using EventPlatform.Application.Features.Halls;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.Api.Controllers.Halls;

// Halls of any venue for the platform admin (onboarding and support), as in the venue portal
// (VenueHallsController); also for a deactivated venue.
[ApiController]
[Authorize(Policy = ApiAuthorization.Admin)]
[Route("api/admin/venues/{venueId:guid}/halls")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
public sealed class AdminHallsController(HallService halls, CurrentAccount account) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<HallSummary>>> List(Guid venueId, CancellationToken cancellationToken) =>
        (await halls.ListAsync(venueId, cancellationToken)).ToActionResult(this);

    [HttpPost]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<HallDetail>> Create(Guid venueId, CreateHallRequest request, CancellationToken cancellationToken) =>
        (await halls.CreateAsync(venueId, request.Name, request.Level, request.IsStepFree, request.Notes,
            request.Columns ?? Hall.DefaultColumns, request.Rows ?? Hall.DefaultRows, cancellationToken)).ToActionResult(this);

    [HttpGet("{hallId:guid}")]
    public async Task<ActionResult<HallDetail>> Get(Guid venueId, Guid hallId, CancellationToken cancellationToken) =>
        (await halls.GetAsync(venueId, hallId, cancellationToken)).ToActionResult(this);

    [HttpPut("{hallId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<HallDetail>> UpdateDetails(
        Guid venueId, Guid hallId, HallDetailsRequest request, CancellationToken cancellationToken) =>
        (await halls.UpdateDetailsAsync(venueId, hallId, request.Name, request.Level, request.IsStepFree, request.Notes,
            cancellationToken)).ToActionResult(this);

    [HttpPut("{hallId:guid}/layout")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<HallDetail>> SaveLayout(
        Guid venueId, Guid hallId, HallLayoutRequest request, CancellationToken cancellationToken) =>
        (await halls.SaveLayoutAsync(venueId, hallId, request.Version, request.Columns, request.Rows, request.Items, account.Id,
            cancellationToken)).ToActionResult(this);

    [HttpDelete("{hallId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<ActionResult> Delete(Guid venueId, Guid hallId, CancellationToken cancellationToken) =>
        (await halls.DeleteAsync(venueId, hallId, account.Id, cancellationToken)).ToActionResult(this);
}
