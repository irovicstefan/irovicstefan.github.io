using EventPlatform.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace EventPlatform.Infrastructure.Auth;

// Retention of sign-in records (plan 16.8, 18.1): the sign-in record after 90 days, sign-in requests
// after a week (they expire in minutes) and ended sessions 90 days after they ended. These are
// technical records with their own lifecycle, so they are removed, unlike application data.
internal sealed class AuthRetentionService(IServiceScopeFactory scopes, TimeProvider time, ILogger<AuthRetentionService> logger) : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromHours(6);
    private static readonly TimeSpan RecordRetention = TimeSpan.FromDays(90);
    private static readonly TimeSpan RequestRetention = TimeSpan.FromDays(7);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(Interval, time);
        do
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                var db = scope.ServiceProvider.GetRequiredService<EventPlatformDbContext>();
                var now = time.GetUtcNow();
                await db.AuthEvents.Where(item => item.OccurredAtUtc < now - RecordRetention).ExecuteDeleteAsync(stoppingToken);
                await db.LoginChallenges.Where(item => item.CreatedAtUtc < now - RequestRetention).ExecuteDeleteAsync(stoppingToken);
                await db.UserSessions
                    .Where(item => (item.RevokedAtUtc ?? item.ExpiresAtUtc) < now - RecordRetention)
                    .ExecuteDeleteAsync(stoppingToken);
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                logger.LogWarning(exception, "Removing old sign-in records failed; the next run tries again.");
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
