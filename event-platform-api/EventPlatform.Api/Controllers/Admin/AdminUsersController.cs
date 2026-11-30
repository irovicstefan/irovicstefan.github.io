using System.ComponentModel.DataAnnotations;
using EventPlatform.Api.Errors;
using EventPlatform.Api.Security;
using EventPlatform.Application.Features.Admin;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.Api.Controllers.Admin;

[ApiController]
[Authorize(Policy = ApiAuthorization.Admin)]
[Route("api/admin/users")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
public sealed class AdminUsersController(AdminService admin, CurrentAccount account) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<IReadOnlyList<AdminUserSummary>>> Search(
        [StringLength(320)] string? query, bool activeOnly, CancellationToken cancellationToken) =>
        Ok(await admin.SearchUsersAsync(query, activeOnly, cancellationToken));

    [HttpGet("{userId:guid}")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AdminUserDetail>> Get(Guid userId, CancellationToken cancellationToken) =>
        (await admin.GetUserAsync(userId, cancellationToken)).ToActionResult(this);

    // Takes effect on the account's next request: the API checks the account on every request.
    [HttpPut("{userId:guid}/active")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AdminUserDetail>> SetActive(
        Guid userId, SetActiveRequest request, CancellationToken cancellationToken) =>
        (await admin.SetUserActiveAsync(account.Id, userId, request.IsActive!.Value, cancellationToken)).ToActionResult(this);

    [HttpPut("{userId:guid}/admin")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AdminUserDetail>> SetAdmin(
        Guid userId, SetAdminRoleRequest request, CancellationToken cancellationToken) =>
        (await admin.SetUserAdminAsync(account.Id, userId, request.IsAdmin!.Value, cancellationToken)).ToActionResult(this);
}
