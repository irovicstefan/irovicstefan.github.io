using System.Threading.RateLimiting;
using EventPlatform.Api.Errors;
using EventPlatform.Application.Results;
using Microsoft.AspNetCore.RateLimiting;

namespace EventPlatform.Api.Security;

// Limits per IP address on the anonymous endpoints: the sign-in (plan 16.8), on top of its per-address
// limits, so one source cannot ask for codes for many addresses or try many codes; and the invitation
// links (plan 18.2), so one source cannot probe many tokens.
internal static class ApiRateLimiting
{
    internal const string CodeRequests = "sign-in-code";
    internal const string CodeChecks = "sign-in-check";
    internal const string InvitationLinks = "invitation-links";

    internal static void AddEventPlatformRateLimiting(this IServiceCollection services)
    {
        services.AddRateLimiter(options =>
        {
            options.AddPolicy(CodeRequests, context => Window(context, permits: 20, TimeSpan.FromHours(1)));
            options.AddPolicy(CodeChecks, context => Window(context, permits: 50, TimeSpan.FromHours(1)));
            options.AddPolicy(InvitationLinks, context => Window(context, permits: 100, TimeSpan.FromHours(1)));
            options.OnRejected = (context, _) =>
            {
                var policy = context.HttpContext.GetEndpoint()?.Metadata.GetMetadata<EnableRateLimitingAttribute>()?.PolicyName;
                var error = policy == InvitationLinks ? AppErrors.RateLimited : AppErrors.SignInRateLimited;
                return new ValueTask(ApiProblems.WriteAsync(context.HttpContext, error with { RetryAfter = TimeSpan.FromHours(1) }));
            };
        });
    }

    // Forwarded headers run first, so behind the reverse proxy this is the client's address.
    private static RateLimitPartition<string> Window(HttpContext context, int permits, TimeSpan window) =>
        RateLimitPartition.GetFixedWindowLimiter(context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = permits, Window = window, QueueLimit = 0 });
}
