using System.Net;
using System.Text.Json;
using System.Text.Json.Serialization;
using EventPlatform.Api.Errors;
using EventPlatform.Api.Security;
using EventPlatform.Application;
using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Guests;
using EventPlatform.Application.Features.Halls;
using EventPlatform.Application.Features.Teams;
using EventPlatform.Application.Results;
using EventPlatform.Infrastructure;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Localization;
using Microsoft.AspNetCore.Mvc;

var builder = WebApplication.CreateBuilder(args);

// The API takes only small JSON bodies: the largest, a hall layout of 150 items or a bulk action on
// 1,000 guests, stays far below 100 KB. Kestrel's default of 30 MB would let one request tie up memory
// for nothing. Uploads (plan 18.2) will raise it for their own endpoints with [RequestSizeLimit].
builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = 1024 * 1024);

// Keep framework request logs quiet when hosting without appsettings.json.
if (builder.Configuration["Logging:LogLevel:Microsoft.AspNetCore"] is null)
    builder.Logging.AddFilter("Microsoft.AspNetCore", LogLevel.Warning);

builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddSingleton(builder.Configuration.GetSection(TeamLimits.SectionName).Get<TeamLimits>() ?? new TeamLimits());
builder.Services.AddSingleton(builder.Configuration.GetSection(HallLimits.SectionName).Get<HallLimits>() ?? new HallLimits());
builder.Services.AddSingleton(builder.Configuration.GetSection(GuestLimits.SectionName).Get<GuestLimits>() ?? new GuestLimits());
var authSettings = SignInConfiguration.ReadAuthSettings(builder.Configuration, builder.Environment, out var generatedCodeSecret);
builder.Services.AddSingleton(authSettings);
var publicOrigin = SignInConfiguration.ReadPublicOrigin(builder.Configuration, builder.Environment);
builder.Services.AddSingleton(publicOrigin);
builder.Services.AddSingleton(SignInConfiguration.ReadEmailSettings(builder.Configuration, builder.Environment, publicOrigin));
builder.Services.AddSingleton(SignInConfiguration.ReadTurnstileSettings(builder.Configuration, builder.Environment, publicOrigin));
builder.Services.AddEventPlatformAuthentication(builder.Environment, authSettings);
builder.Services.AddEventPlatformRateLimiting();
builder.Services.AddEventPlatformAuthorization();
builder.Services.AddAntiforgery(options =>
{
    options.HeaderName = "X-XSRF-TOKEN";
    options.Cookie.SecurePolicy = builder.Environment.IsDevelopment() ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
});
var dataProtection = builder.Services.AddDataProtection().SetApplicationName("EventPlatform");
if (builder.Configuration["DataProtection:KeyPath"] is { Length: > 0 } keyPath)
    dataProtection.PersistKeysToFileSystem(new DirectoryInfo(keyPath));

builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    foreach (var proxy in builder.Configuration.GetSection("ReverseProxy:KnownProxies").Get<string[]>() ?? [])
        options.KnownProxies.Add(IPAddress.Parse(proxy));
    foreach (var network in builder.Configuration.GetSection("ReverseProxy:KnownNetworks").Get<string[]>() ?? [])
        options.KnownIPNetworks.Add(System.Net.IPNetwork.Parse(network));
});
builder.Services.Configure<RequestLocalizationOptions>(options =>
{
    options.SetDefaultCulture("en").AddSupportedCultures("en", "sr-Latn").AddSupportedUICultures("en", "sr-Latn");
    options.RequestCultureProviders = [new AcceptLanguageHeaderRequestCultureProvider()];
});
builder.Services.AddProblemDetails();
builder.Services.AddLocalization();
builder.Services.AddExceptionHandler<ApiExceptionHandler>();
builder.Services.AddControllers(options => options.Filters.Add<ApiAntiforgeryFilter>())
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase)))
    .ConfigureApiBehaviorOptions(options => options.InvalidModelStateResponseFactory = context =>
        ApiProblems.ToActionResult(context.HttpContext, AppErrors.InvalidRequest));
builder.Services.AddOpenApi();

var app = builder.Build();
if (generatedCodeSecret)
    app.Logger.LogWarning("Auth:CodeSecret is not set; a random key is used, so codes sent before a restart stop working.");
var serveWeb = app.Environment.WebRootFileProvider.GetFileInfo("index.html").Exists;

// Localization runs outside the exception handler so that 500 responses use the request language.
app.UseRequestLocalization();
app.UseExceptionHandler();
app.UseForwardedHeaders();
app.UseStatusCodePages(context => context.HttpContext.Request.Path.StartsWithSegments("/api")
    ? ApiProblems.WriteAsync(context.HttpContext, ApiProblems.ForStatus(context.HttpContext.Response.StatusCode), context.HttpContext.Response.StatusCode)
    : Task.CompletedTask);
if (serveWeb)
{
    app.UseDefaultFiles();
    app.UseStaticFiles();
}
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

if (app.Environment.IsDevelopment())
    app.MapOpenApi("/api/openapi/{documentName}.json");

app.MapControllers();
app.MapFallback("/api/{**path}", context => ApiProblems.WriteAsync(context, AppErrors.NotFound));
if (serveWeb)
    app.MapFallbackToFile("index.html");

app.Run();
