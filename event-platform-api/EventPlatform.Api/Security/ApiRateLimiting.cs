using System.Threading.RateLimiting;
using EventPlatform.Api.Errors;
using EventPlatform.Application.Results;
using Microsoft.AspNetCore.RateLimiting;

namespace EventPlatform.Api.Security;

// Limits per IP address on the sign-in endpoints (plan 16.8), on top of the per-address limits of the
// sign-in itself: one source cannot ask for codes for many addresses or try many codes.
internal static class ApiRateLimiting
{
    internal const string CodeRequests = "sign-in-code";
    internal const string CodeChecks = "sign-in-check";

    internal static void AddEventPlatformRateLimiting(this IServiceCollection services)
    {
        services.AddRateLimiter(options =>
        {
            options.AddPolicy(CodeRequests, context => Window(context, permits: 20, TimeSpan.FromHours(1)));
            options.AddPolicy(CodeChecks, context => Window(context, permits: 50, TimeSpan.FromHours(1)));
            options.OnRejected = (context, _) =>
            {
                context.HttpContext.Response.Headers.RetryAfter = "3600";
                return new ValueTask(ApiProblems.WriteAsync(context.HttpContext, AppErrors.SignInRateLimited, StatusCodes.Status429TooManyRequests));
            };
        });
    }

    // Forwarded headers run first, so behind the reverse proxy this is the client's address.
    private static RateLimitPartition<string> Window(HttpContext context, int permits, TimeSpan window) =>
        RateLimitPartition.GetFixedWindowLimiter(context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = permits, Window = window, QueueLimit = 0 });
}
