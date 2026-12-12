using System.Globalization;
using EventPlatform.Api.Errors;
using EventPlatform.Api.Security;
using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Results;
using EventPlatform.Infrastructure.Auth;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace EventPlatform.Api.Controllers.Auth;

// Sign-in without passwords, sign-out and "sign out everywhere else" (plan 16.8). The anonymous writes take JSON
// only and must come from the app's own origin, which together keep other sites from signing a
// browser in; authenticated writes are checked by the antiforgery filter.
[ApiController]
[Authorize]
[Route("api/auth")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class AuthController(
    SignInService signIn,
    AccountService accounts,
    CurrentAccount account,
    PublicOrigin origin,
    IAntiforgery antiforgery,
    IAuthorizationService authorization,
    IWebHostEnvironment environment) : ControllerBase
{
    [AllowAnonymous]
    [HttpGet("options")]
    public ActionResult<SignInOptionsResponse> GetOptions([FromServices] TurnstileSettings turnstile) =>
        Ok(new SignInOptionsResponse(turnstile.IsEnabled ? turnstile.SiteKey : null, SignInService.BotCheckAction, SignInService.CodeLength));

    // 202 for every valid address, whether or not it has an account. 429 SIGN_IN_TOO_SOON,
    // SIGN_IN_RATE_LIMITED or SIGN_IN_LOCKED; 400 SIGN_IN_BOT_CHECK; 503 EMAIL_UNAVAILABLE.
    [AllowAnonymous]
    [HttpPost("code")]
    [EnableRateLimiting(ApiRateLimiting.CodeRequests)]
    [ProducesResponseType<CodeSentResponse>(StatusCodes.Status202Accepted)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<ActionResult<CodeSentResponse>> RequestCode(CodeRequest request, CancellationToken cancellationToken)
    {
        if (!origin.Allows(Request))
            return ApiProblems.ToActionResult(HttpContext, AppErrors.AccessDenied);

        var returnUrl = IsAppReturnPath(request.ReturnUrl) ? request.ReturnUrl : null;
        var result = await signIn.RequestCodeAsync(request.Email, returnUrl, request.BotToken, CultureInfo.CurrentUICulture,
            SignInRequest(), cancellationToken);
        return result.IsSuccess
            ? StatusCode(StatusCodes.Status202Accepted,
                new CodeSentResponse((int)result.Value.ResendAfter.TotalSeconds, (int)result.Value.ExpiresIn.TotalSeconds))
            : ApiProblems.ToActionResult(HttpContext, result.Error);
    }

    // 400 SIGN_IN_CODE_INVALID for a wrong, used or expired code; 429 SIGN_IN_LOCKED.
    [AllowAnonymous]
    [HttpPost("code/verify")]
    [EnableRateLimiting(ApiRateLimiting.CodeChecks)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests)]
    public async Task<ActionResult<SignedInResponse>> VerifyCode(VerifyCodeRequest request, CancellationToken cancellationToken) =>
        origin.Allows(Request)
            ? await CompleteAsync(await signIn.VerifyCodeAsync(request.Email, request.Code, SignInRequest(), cancellationToken), cancellationToken)
            : ApiProblems.ToActionResult(HttpContext, AppErrors.AccessDenied);

    // 400 SIGN_IN_LINK_INVALID for a used, replaced or expired link.
    [AllowAnonymous]
    [HttpPost("link/verify")]
    [EnableRateLimiting(ApiRateLimiting.CodeChecks)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<SignedInResponse>> VerifyLink(VerifyLinkRequest request, CancellationToken cancellationToken) =>
        origin.Allows(Request)
            ? await CompleteAsync(await signIn.VerifyLinkAsync(request.Token, SignInRequest(), cancellationToken), cancellationToken)
            : ApiProblems.ToActionResult(HttpContext, AppErrors.AccessDenied);

    [HttpGet("me")]
    public async Task<ActionResult<CurrentUserResponse>> GetMe()
    {
        var token = antiforgery.GetAndStoreTokens(HttpContext).RequestToken!;
        Response.Cookies.Append("XSRF-TOKEN", token, new CookieOptions
        {
            HttpOnly = false,
            SameSite = SameSiteMode.Strict,
            Secure = Request.IsHttps || !environment.IsDevelopment(),
            Path = "/"
        });

        return Ok(await CurrentUserAsync(account.Id, account.DisplayName, account.Email));
    }

    // The name others see in teams, asked after the first sign-in.
    [HttpPut("me/name")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<CurrentUserResponse>> SetName(DisplayNameRequest request, CancellationToken cancellationToken)
    {
        var result = await accounts.SetDisplayNameAsync(account.Id, request.DisplayName, cancellationToken);
        return result.IsSuccess
            ? Ok(await CurrentUserAsync(result.Value.Id, result.Value.DisplayName, result.Value.Email))
            : ApiProblems.ToActionResult(HttpContext, result.Error);
    }

    // Ends this session. A same-origin form post, so an expired session can still sign out. `returnUrl`
    // (a page of the app) is where the browser goes next, e.g. back to an invitation to sign in with
    // another address; otherwise the home page.
    [AllowAnonymous]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout([FromForm] string? returnUrl, CancellationToken cancellationToken)
    {
        if (!origin.Allows(Request))
            return LocalRedirect("/");

        if (account.User is { } user && account.SessionId is { } sessionId)
            await signIn.SignOutAsync(user.Id, sessionId, SignInRequest(), cancellationToken);
        await HttpContext.SignOutAsync(ApiAuthentication.CookieScheme);
        Response.Cookies.Delete("XSRF-TOKEN", new CookieOptions { Path = "/" });
        return LocalRedirect(IsAppReturnPath(returnUrl) ? returnUrl! : "/");
    }

    // "Sign out everywhere else": every session of the account except this one.
    [HttpDelete("sessions")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> RevokeOtherSessions(CancellationToken cancellationToken)
    {
        await signIn.RevokeOtherSessionsAsync(account.Id, account.SessionId!.Value, SignInRequest(), cancellationToken);
        return NoContent();
    }

    private async Task<ActionResult<SignedInResponse>> CompleteAsync(Result<SignedIn> result, CancellationToken cancellationToken)
    {
        if (!result.IsSuccess)
            return ApiProblems.ToActionResult(HttpContext, result.Error);

        // A sign-in replaces the session this browser had, of another account or the same one, so the
        // earlier cookie value stops working instead of staying valid next to the new one.
        if (account.User is { } previous && account.SessionId is { } previousSession)
            await signIn.SignOutAsync(previous.Id, previousSession, SignInRequest(), cancellationToken);
        await ApiAuthentication.SignInAsync(HttpContext, result.Value);
        return Ok(new SignedInResponse(result.Value.ReturnUrl, result.Value.User.DisplayName is null));
    }

    private async Task<CurrentUserResponse> CurrentUserAsync(Guid id, string? displayName, string email)
    {
        var adminAccess = await authorization.AuthorizeAsync(User, ApiAuthorization.Admin);
        return new CurrentUserResponse(id, displayName, email, adminAccess.Succeeded);
    }

    private SignInRequest SignInRequest() => new(HttpContext.Connection.RemoteIpAddress?.ToString());

    // Only pages of the app, so a sign-in link cannot send anyone elsewhere.
    private bool IsAppReturnPath(string? value)
    {
        if (value is null || !value.StartsWith('/') || !Url.IsLocalUrl(value) || value.Contains('\\') ||
            !Uri.TryCreate(new Uri("http://localhost"), value, out var target))
            return false;

        var path = new PathString(target.AbsolutePath);
        return path == "/" || path.StartsWithSegments("/events") || path.StartsWithSegments("/venues") ||
            path.StartsWithSegments("/admin") || path.StartsWithSegments("/invite") || path == "/account";
    }
}
