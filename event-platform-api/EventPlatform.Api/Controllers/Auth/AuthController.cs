using Auth0.AspNetCore.Authentication;
using EventPlatform.Api.Security;
using EventPlatform.Application.Results;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.Api.Controllers.Auth;

[ApiController]
[Authorize]
[Route("api/auth")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class AuthController(CurrentAccount account, IAntiforgery antiforgery, IAuthorizationService authorization, IWebHostEnvironment environment) : ControllerBase
{
    [AllowAnonymous]
    [HttpGet("login")]
    public async Task<IActionResult> Login(string? intent, string? lang, string? returnUrl, [FromServices] IAuthenticationSchemeProvider schemes)
    {
        if (await schemes.GetSchemeAsync(ApiAuthentication.Auth0Scheme) is null)
            return LocalRedirect($"/login?code={AppErrors.AuthUnavailable.Code}");

        // "/" lets the web app choose the account's start page (admin, venue or event portal).
        var target = IsAppReturnPath(returnUrl) ? returnUrl! : "/";
        var properties = new LoginAuthenticationPropertiesBuilder().WithRedirectUri(target);
        properties.WithParameter("ui_locales", lang == "sr-Latn" ? "sr" : "en");
        if (intent == "signup")
            properties.WithParameter("screen_hint", "signup");

        return Challenge(properties.Build(), ApiAuthentication.Auth0Scheme);
    }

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

        var adminAccess = await authorization.AuthorizeAsync(User, ApiAuthorization.Admin);
        return Ok(new CurrentUserResponse(account.Id, account.DisplayName, account.Email, adminAccess.Succeeded));
    }

    [AllowAnonymous]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout([FromServices] AuthBrowserUrls? urls = null)
    {
        // The antiforgery filter validates authenticated writes. An expired session can still
        // initiate provider logout from our own browser form with its same-origin POST.
        if (User.Identity?.IsAuthenticated != true &&
            (urls is null || Request.Headers.Origin.Count != 1 ||
             !string.Equals(Request.Headers.Origin[0], urls.Origin, StringComparison.OrdinalIgnoreCase)))
            return LocalRedirect("/");

        await HttpContext.SignOutAsync(ApiAuthentication.CookieScheme);
        Response.Cookies.Delete("XSRF-TOKEN", new CookieOptions { Path = "/" });
        if (urls is null)
            return LocalRedirect("/");

        var properties = new LogoutAuthenticationPropertiesBuilder().WithRedirectUri(urls.Home).Build();
        return SignOut(properties, ApiAuthentication.Auth0Scheme);
    }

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
