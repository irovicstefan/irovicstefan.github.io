using EventPlatform.Api.Errors;
using EventPlatform.Api.Security;
using EventPlatform.Application.Features.Invitations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace EventPlatform.Api.Controllers.Invitations;

// Invitation links (/invite/:token, plan 16.9). The preview is public, so the page can explain the
// invitation before sign-in; accepting needs the active account with the invited address
// (403 INVITATION_WRONG_ACCOUNT for any other). Requests per IP address are limited (429 RATE_LIMITED).
[ApiController]
[Route("api/invitations/{token}")]
[EnableRateLimiting(ApiRateLimiting.InvitationLinks)]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class InvitationsController(InvitationService invitations, CurrentAccount account) : ControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<InvitationPreview>> Preview(string token, CancellationToken cancellationToken) =>
        (await invitations.PreviewAsync(token, account.IsSignedIn ? account.Email : null, cancellationToken)).ToActionResult(this);

    [HttpPost("accept")]
    [Authorize]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AcceptedInvitation>> Accept(string token, CancellationToken cancellationToken) =>
        (await invitations.AcceptAsync(token, account.Id, account.Email, cancellationToken)).ToActionResult(this);
}
