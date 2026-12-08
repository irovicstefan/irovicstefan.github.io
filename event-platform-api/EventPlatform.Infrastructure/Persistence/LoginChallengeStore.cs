using EventPlatform.Application.Features.Auth;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

internal sealed class LoginChallengeStore(EventPlatformDbContext db) : ILoginChallengeStore
{
    public async Task<ChallengeRequestResult> CreateAsync(
        LoginChallenge challenge, AuthSettings limits, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var email = challenge.Email;
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        // Requests for one address wait for each other, so the limits below hold when they arrive at once.
        await db.Database.ExecuteSqlInterpolatedAsync($"SELECT pg_advisory_xact_lock(hashtextextended({email}, 0))", cancellationToken);

        var requests = db.LoginChallenges.Where(item => item.Email == email);
        var latest = await requests.MaxAsync(item => (DateTimeOffset?)item.CreatedAtUtc, cancellationToken);
        if (latest is { } last && last + limits.ResendDelay > now)
            return new ChallengeRequestResult(ChallengeRequestOutcome.TooSoon, last + limits.ResendDelay - now);
        if (await requests.CountAsync(item => item.CreatedAtUtc > now - TimeSpan.FromMinutes(15), cancellationToken) >= limits.MaxCodesPer15Minutes ||
            await requests.CountAsync(item => item.CreatedAtUtc > now - TimeSpan.FromDays(1), cancellationToken) >= limits.MaxCodesPerDay)
            return new ChallengeRequestResult(ChallengeRequestOutcome.TooMany);

        // Only the newest code and link work.
        await Open(requests, now).ExecuteUpdateAsync(setters => setters.SetProperty(item => item.InvalidatedAtUtc, now), cancellationToken);
        db.LoginChallenges.Add(challenge);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return new ChallengeRequestResult(ChallengeRequestOutcome.Created);
    }

    public Task<LoginChallenge?> FindOpenAsync(string email, DateTimeOffset now, CancellationToken cancellationToken) =>
        Open(db.LoginChallenges.AsNoTracking().Where(item => item.Email == email), now)
            .OrderByDescending(item => item.CreatedAtUtc)
            .FirstOrDefaultAsync(cancellationToken);

    public async Task<ChallengeAttemptResult> AttemptAsync(
        Guid challengeId, bool codeMatches, int maxAttempts, DateTimeOffset now, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var challenge = await LockOpenAsync(challengeId, now, cancellationToken);
        if (challenge is null)
            return new ChallengeAttemptResult(ChallengeAttemptOutcome.Gone);

        ChallengeAttemptResult result;
        if (codeMatches)
        {
            challenge.ConsumedAtUtc = now;
            result = new ChallengeAttemptResult(ChallengeAttemptOutcome.Consumed, challenge.Email, challenge.ReturnUrl);
        }
        else
        {
            challenge.FailedAttempts++;
            if (challenge.FailedAttempts >= maxAttempts)
                challenge.InvalidatedAtUtc = now;
            result = new ChallengeAttemptResult(ChallengeAttemptOutcome.Rejected);
        }

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return result;
    }

    public async Task<ChallengeAttemptResult> ConsumeTokenAsync(byte[] tokenHash, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var id = await db.LoginChallenges.Where(item => item.TokenHash == tokenHash).Select(item => (Guid?)item.Id).SingleOrDefaultAsync(cancellationToken);
        if (id is null)
            return new ChallengeAttemptResult(ChallengeAttemptOutcome.Gone);

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var challenge = await LockOpenAsync(id.Value, now, cancellationToken);
        if (challenge is null)
            return new ChallengeAttemptResult(ChallengeAttemptOutcome.Gone);

        challenge.ConsumedAtUtc = now;
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return new ChallengeAttemptResult(ChallengeAttemptOutcome.Consumed, challenge.Email, challenge.ReturnUrl);
    }

    // Read after the row lock, so a code or link used or ended meanwhile is not accepted again.
    private async Task<LoginChallenge?> LockOpenAsync(Guid challengeId, DateTimeOffset now, CancellationToken cancellationToken)
    {
        await db.Database.SqlQuery<Guid>($"""SELECT id AS "Value" FROM login_challenges WHERE id = {challengeId} FOR UPDATE""")
            .ToListAsync(cancellationToken);
        return await Open(db.LoginChallenges.Where(item => item.Id == challengeId), now).SingleOrDefaultAsync(cancellationToken);
    }

    private static IQueryable<LoginChallenge> Open(IQueryable<LoginChallenge> challenges, DateTimeOffset now) =>
        challenges.Where(item => item.ConsumedAtUtc == null && item.InvalidatedAtUtc == null && item.ExpiresAtUtc > now);
}
