using System.Threading.RateLimiting;
using EventPlatform.Api.Errors;
using EventPlatform.Application.Results;
using Microsoft.AspNetCore.RateLimiting;

namespace EventPlatform.Api.Security;

// Limits per IP address on the anonymous endpoints: the sign-in (plan 16.8), on top of its per-address
// limits, so one source cannot ask for codes for many addresses or try many codes; and the invitation
// links (plan 18.2), so one source cannot probe many tokens. They run before the endpoint, so a
// refused request costs no Turnstile or database call.
internal static class ApiRateLimiting
{
    internal const string CodeRequests = "sign-in-code";
    internal const string CodeChecks = "sign-in-check";
    internal const string InvitationLinks = "invitation-links";

    private static readonly TimeSpan Window = TimeSpan.FromHours(1);
    // A sliding hour in 10-minute segments: no burst of twice the limit around the turn of a fixed
    // window, and a refused source waits until its oldest segment leaves, not a whole hour.
    private const int SegmentsPerWindow = 6;

    internal static void AddEventPlatformRateLimiting(this IServiceCollection services)
    {
        services.AddRateLimiter(options =>
        {
            options.AddPolicy(CodeRequests, context => PerAddress(context, permits: 20));
            options.AddPolicy(CodeChecks, context => PerAddress(context, permits: 50));
            options.AddPolicy(InvitationLinks, context => PerAddress(context, permits: 100));
            options.OnRejected = (context, _) =>
            {
                var policy = context.HttpContext.GetEndpoint()?.Metadata.GetMetadata<EnableRateLimitingAttribute>()?.PolicyName;
                var error = policy == InvitationLinks ? AppErrors.RateLimited : AppErrors.SignInRateLimited;
                var retryAfter = context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var wait) ? wait : Window / SegmentsPerWindow;
                return new ValueTask(ApiProblems.WriteAsync(context.HttpContext, error with { RetryAfter = retryAfter }));
            };
        });
    }

    // Forwarded headers run first, so behind the reverse proxy this is the client's address.
    private static RateLimitPartition<string> PerAddress(HttpContext context, int permits) =>
        RateLimitPartition.GetSlidingWindowLimiter(context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new SlidingWindowRateLimiterOptions
            {
                PermitLimit = permits,
                Window = Window,
                SegmentsPerWindow = SegmentsPerWindow,
                QueueLimit = 0
            });
}
