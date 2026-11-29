using EventPlatform.Api.Security;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.Api.Controllers.Admin;

[ApiController]
[Authorize(Policy = ApiAuthorization.Admin)]
[Route("api/admin/access")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class AdminAccessController : ControllerBase
{
    [HttpGet]
    public IActionResult Get() => NoContent();
}
