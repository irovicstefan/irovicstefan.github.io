using EventPlatform.Api.Errors;
using EventPlatform.Api.Security;
using EventPlatform.Application.Features.Halls;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.Api.Controllers.Halls;

// Halls and schemes of one venue for its team (plan 8.2 VEN-04, 8.5): the team reads them, owners
// create, change and delete them.
[ApiController]
[Authorize]
[Route("api/venues/{venueId:guid}/halls")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
public sealed class VenueHallsController(VenueAccess access, HallService halls, CurrentAccount account) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<HallSummary>>> List(Guid venueId, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ReadVenue, cancellationToken) ??
        (await halls.ListAsync(venueId, cancellationToken)).ToActionResult(this);

    // 409 HALL_LIMIT_REACHED when the venue has as many halls as allowed.
    [HttpPost]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<HallDetail>> Create(Guid venueId, CreateHallRequest request, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await halls.CreateAsync(venueId, request.Name, request.Level, request.IsStepFree, request.Notes,
            request.Columns ?? Hall.DefaultColumns, request.Rows ?? Hall.DefaultRows, cancellationToken)).ToActionResult(this);

    [HttpGet("{hallId:guid}")]
    public async Task<ActionResult<HallDetail>> Get(Guid venueId, Guid hallId, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ReadVenue, cancellationToken) ??
        (await halls.GetAsync(venueId, hallId, cancellationToken)).ToActionResult(this);

    [HttpPut("{hallId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<HallDetail>> UpdateDetails(
        Guid venueId, Guid hallId, HallDetailsRequest request, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await halls.UpdateDetailsAsync(venueId, hallId, request.Name, request.Level, request.IsStepFree, request.Notes,
            cancellationToken)).ToActionResult(this);

    // 409 HALL_CHANGED when the scheme was saved meanwhile.
    [HttpPut("{hallId:guid}/layout")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<HallDetail>> SaveLayout(
        Guid venueId, Guid hallId, HallLayoutRequest request, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await halls.SaveLayoutAsync(venueId, hallId, request.Version, request.Columns, request.Rows, request.Items, account.Id,
            cancellationToken)).ToActionResult(this);

    // Soft delete; events keep their own copy of the scheme.
    [HttpDelete("{hallId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult> Delete(Guid venueId, Guid hallId, CancellationToken cancellationToken) =>
        await access.DenyAsync(this, venueId, ApiAuthorization.ManageVenue, cancellationToken) ??
        (await halls.DeleteAsync(venueId, hallId, account.Id, cancellationToken)).ToActionResult(this);
}
