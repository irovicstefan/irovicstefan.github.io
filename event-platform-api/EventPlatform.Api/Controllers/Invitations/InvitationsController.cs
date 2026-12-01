using EventPlatform.Api.Errors;
using EventPlatform.Api.Security;
using EventPlatform.Application.Features.Invitations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.Api.Controllers.Invitations;

// Invitation links (/invite/:token). The preview is public, so the page can explain the invitation
// before sign-in; accepting needs an active account.
[ApiController]
[Route("api/invitations/{token}")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class InvitationsController(InvitationService invitations, CurrentAccount account) : ControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<InvitationPreview>> Preview(string token, CancellationToken cancellationToken) =>
        (await invitations.PreviewAsync(token, cancellationToken)).ToActionResult(this);

    [HttpPost("accept")]
    [Authorize]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AcceptedInvitation>> Accept(string token, CancellationToken cancellationToken) =>
        (await invitations.AcceptAsync(token, account.Id, cancellationToken)).ToActionResult(this);
}
