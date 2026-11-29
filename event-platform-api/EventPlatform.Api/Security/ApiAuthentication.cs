using System.Globalization;
using System.Security.Claims;
using Auth0.AspNetCore.Authentication;
using EventPlatform.Api.Errors;
using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Results;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.OpenIdConnect;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;

namespace EventPlatform.Api.Security;

internal static class ApiAuthentication
{
    internal const string CallbackPath = "/api/auth/callback";
    internal static readonly string Auth0Scheme = Auth0Constants.AuthenticationScheme;
    internal const string CookieScheme = CookieAuthenticationDefaults.AuthenticationScheme;

    private const string SessionStarted = "session_started";
    private const string IdentityIssuer = "identity_issuer";
    private static readonly TimeSpan AbsoluteLifetime = TimeSpan.FromDays(30);

    internal static bool AddEventPlatformAuthentication(this IServiceCollection services, IConfiguration configuration, IWebHostEnvironment environment)
    {
        services.AddScoped<CurrentAccount>();
        var secure = environment.IsDevelopment() ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
        var authentication = services.AddAuthentication(CookieScheme).AddCookie(CookieScheme, options =>
        {
            options.Cookie.Name = "EventPlatform.Session";
            options.Cookie.HttpOnly = true;
            options.Cookie.SameSite = SameSiteMode.Lax;
            options.Cookie.SecurePolicy = secure;
            options.ExpireTimeSpan = TimeSpan.FromDays(14);
            options.SlidingExpiration = true;
            options.Events.OnValidatePrincipal = ValidateSessionAsync;
            options.Events.OnRedirectToLogin = context => ApiProblems.WriteAsync(context.HttpContext, AppErrors.AuthenticationRequired);
            options.Events.OnRedirectToAccessDenied = context => ApiProblems.WriteAsync(context.HttpContext,
                context.HttpContext.RequestServices.GetRequiredService<CurrentAccount>().User?.IsActive == false
                    ? AppErrors.AccountDisabled : AppErrors.AccessDenied);
        });

        var domain = configuration["Auth0:Domain"];
        var clientId = configuration["Auth0:ClientId"];
        var clientSecret = configuration["Auth0:ClientSecret"];
        if (string.IsNullOrWhiteSpace(domain) || string.IsNullOrWhiteSpace(clientId) || string.IsNullOrWhiteSpace(clientSecret))
        {
            if (environment.IsDevelopment())
                return false;

            throw new InvalidOperationException("Auth0:Domain, Auth0:ClientId, and Auth0:ClientSecret are required outside Development.");
        }

        if (Uri.CheckHostName(domain) != UriHostNameType.Dns)
            throw new InvalidOperationException("Auth0:Domain must be a hostname.");

        if (!Uri.TryCreate(configuration["PublicOrigin"], UriKind.Absolute, out var origin) ||
            (origin.Scheme != Uri.UriSchemeHttps && !(environment.IsDevelopment() && origin.Scheme == Uri.UriSchemeHttp && origin.IsLoopback)) ||
            origin.AbsolutePath != "/" || origin.Query.Length > 0 || origin.Fragment.Length > 0 || origin.UserInfo.Length > 0)
            throw new InvalidOperationException("PublicOrigin must be the browser-facing application origin.");

        services.AddSingleton(new AuthBrowserUrls(origin.GetLeftPart(UriPartial.Authority), new Uri(origin, CallbackPath).AbsoluteUri, origin.AbsoluteUri));
        authentication.AddAuth0WebAppAuthentication(options =>
        {
            options.Domain = domain;
            options.ClientId = clientId;
            options.ClientSecret = clientSecret;
            options.SkipCookieMiddleware = true;
            options.CookieAuthenticationScheme = CookieScheme;
            options.SignInScheme = CookieScheme;
            options.CallbackPath = CallbackPath;
            options.ResponseType = OpenIdConnectResponseType.Code;
            options.Scope = "openid profile email";
            options.OpenIdConnectEvents = new OpenIdConnectEvents
            {
                OnRedirectToIdentityProvider = context =>
                {
                    context.ProtocolMessage.RedirectUri = context.HttpContext.RequestServices.GetRequiredService<AuthBrowserUrls>().Callback;
                    return Task.CompletedTask;
                },
                OnTokenValidated = context =>
                {
                    context.Properties!.Items[IdentityIssuer] = context.SecurityToken.Issuer;
                    return Task.CompletedTask;
                },
                OnTicketReceived = ProvisionAccountAsync,
                OnAccessDenied = context => RedirectFailure(context.HttpContext, context.HandleResponse, AppErrors.AuthCancelled),
                OnRemoteFailure = context => RedirectFailure(context.HttpContext, context.HandleResponse, AppErrors.AuthFailed)
            };
        });

        services.PostConfigure<OpenIdConnectOptions>(Auth0Scheme, options =>
        {
            options.MapInboundClaims = false;
            options.SaveTokens = false;
            options.UsePkce = true;
            options.ResponseMode = OpenIdConnectResponseMode.Query;
            options.CorrelationCookie.SameSite = SameSiteMode.Lax;
            options.CorrelationCookie.SecurePolicy = secure;
            options.NonceCookie.SameSite = SameSiteMode.Lax;
            options.NonceCookie.SecurePolicy = secure;
        });
        return true;
    }

    private static async Task ProvisionAccountAsync(TicketReceivedContext context)
    {
        var principal = context.Principal!;
        var properties = context.Properties!;
        properties.Items.Remove(IdentityIssuer, out var issuer);
        var identity = new ExternalIdentity(issuer ?? "", principal.FindFirstValue("sub") ?? "", principal.FindFirstValue("email"),
            bool.TryParse(principal.FindFirstValue("email_verified"), out var verified) && verified, principal.FindFirstValue("name"));

        var accounts = context.HttpContext.RequestServices.GetRequiredService<AccountService>();
        var result = await accounts.SignInAsync(identity, context.HttpContext.RequestAborted);
        if (!result.IsSuccess)
        {
            await RedirectFailure(context.HttpContext, context.HandleResponse, result.Error);
            return;
        }

        context.Response.Headers["Referrer-Policy"] = "no-referrer";
        context.Principal = new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, result.Value.Id.ToString())], CookieScheme));
        var now = context.HttpContext.RequestServices.GetRequiredService<TimeProvider>().GetUtcNow();
        properties.Items[SessionStarted] = now.ToUnixTimeSeconds().ToString(CultureInfo.InvariantCulture);
        properties.IsPersistent = true;
    }

    private static async Task ValidateSessionAsync(CookieValidatePrincipalContext context)
    {
        var services = context.HttpContext.RequestServices;
        var now = services.GetRequiredService<TimeProvider>().GetUtcNow();
        context.Properties.Items.TryGetValue(SessionStarted, out var sessionStarted);
        if (!Guid.TryParse(context.Principal?.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ||
            !long.TryParse(sessionStarted, CultureInfo.InvariantCulture, out var started) ||
            started > now.ToUnixTimeSeconds() || started <= now.Subtract(AbsoluteLifetime).ToUnixTimeSeconds())
        {
            context.RejectPrincipal();
            return;
        }

        var user = await services.GetRequiredService<AccountService>().FindAsync(id, context.HttpContext.RequestAborted);
        if (user is null)
        {
            context.RejectPrincipal();
            return;
        }

        if (!user.IsActive)
            context.ShouldRenew = false;
        services.GetRequiredService<CurrentAccount>().User = user;
    }

    private static Task RedirectFailure(HttpContext context, Action handleResponse, AppError error)
    {
        handleResponse();
        context.Response.Headers["Referrer-Policy"] = "no-referrer";
        context.Response.Redirect($"/login?code={error.Code}");
        return Task.CompletedTask;
    }
}
