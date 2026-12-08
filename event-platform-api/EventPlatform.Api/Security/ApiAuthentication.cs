using System.Security.Claims;
using EventPlatform.Api.Errors;
using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Results;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;

namespace EventPlatform.Api.Security;

// The session of the own sign-in (plan 16.8). The cookie carries only the account and the session id;
// every request checks the session in the database, so sign-out, "sign out everywhere else" and a
// deactivated account end it at once. It lasts 30 days from the last use, like the session row.
internal static class ApiAuthentication
{
    internal const string CookieScheme = CookieAuthenticationDefaults.AuthenticationScheme;
    private const string SessionClaim = "sid";

    internal static void AddEventPlatformAuthentication(
        this IServiceCollection services, IConfiguration configuration, IWebHostEnvironment environment, AuthSettings settings)
    {
        services.AddScoped<CurrentAccount>();
        services.AddSingleton(ReadPublicOrigin(configuration, environment));
        var secure = environment.IsDevelopment() ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
        services.AddAuthentication(CookieScheme).AddCookie(CookieScheme, options =>
        {
            options.Cookie.Name = "EventPlatform.Session";
            options.Cookie.HttpOnly = true;
            options.Cookie.SameSite = SameSiteMode.Lax;
            options.Cookie.SecurePolicy = secure;
            options.ExpireTimeSpan = settings.SessionLifetime;
            options.SlidingExpiration = true;
            options.Events.OnValidatePrincipal = ValidateSessionAsync;
            options.Events.OnRedirectToLogin = context => ApiProblems.WriteAsync(context.HttpContext, AppErrors.AuthenticationRequired);
            options.Events.OnRedirectToAccessDenied = context => ApiProblems.WriteAsync(context.HttpContext,
                context.HttpContext.RequestServices.GetRequiredService<CurrentAccount>().User?.IsActive == false
                    ? AppErrors.AccountDisabled : AppErrors.AccessDenied);
        });
    }

    internal static Task SignInAsync(HttpContext context, SignedIn signedIn) =>
        context.SignInAsync(CookieScheme,
            new ClaimsPrincipal(new ClaimsIdentity(
            [
                new Claim(ClaimTypes.NameIdentifier, signedIn.User.Id.ToString()),
                new Claim(SessionClaim, signedIn.SessionId.ToString())
            ], CookieScheme)),
            new AuthenticationProperties { IsPersistent = true });

    internal static Guid? SessionId(ClaimsPrincipal principal) =>
        Guid.TryParse(principal.FindFirstValue(SessionClaim), out var id) ? id : null;

    private static async Task ValidateSessionAsync(CookieValidatePrincipalContext context)
    {
        var services = context.HttpContext.RequestServices;
        if (context.Principal is not { } principal || SessionId(principal) is not { } sessionId ||
            !Guid.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var userId) ||
            await services.GetRequiredService<SignInService>().FindSessionAccountAsync(sessionId, context.HttpContext.RequestAborted)
                is not { } user || user.Id != userId)
        {
            context.RejectPrincipal();
            await context.HttpContext.SignOutAsync(CookieScheme);
            return;
        }

        var account = services.GetRequiredService<CurrentAccount>();
        account.User = user;
        account.SessionId = sessionId;
    }

    private static PublicOrigin ReadPublicOrigin(IConfiguration configuration, IWebHostEnvironment environment)
    {
        if (!Uri.TryCreate(configuration["PublicOrigin"], UriKind.Absolute, out var origin) ||
            (origin.Scheme != Uri.UriSchemeHttps && !(environment.IsDevelopment() && origin.Scheme == Uri.UriSchemeHttp && origin.IsLoopback)) ||
            origin.AbsolutePath != "/" || origin.Query.Length > 0 || origin.Fragment.Length > 0 || origin.UserInfo.Length > 0)
            throw new InvalidOperationException("PublicOrigin must be the browser-facing application origin, e.g. http://localhost:4200.");

        return new PublicOrigin(origin);
    }
}
