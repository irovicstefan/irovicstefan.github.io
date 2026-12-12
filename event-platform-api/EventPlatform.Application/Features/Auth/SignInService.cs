using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using EventPlatform.Application.Common;
using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Auth;

// Sign-in without passwords (plan 16.8): a code and a link sent to an email address prove that the
// person owns it, and a session in the database keeps them signed in: 30 days from the last use, at
// most 90 days from the sign-in.
// The answer to a code request never reveals whether the address has an account. Codes are guarded
// per code (attempts), per address (resend delay, request limits, lock after wrong codes) and per bot
// check; the API adds limits per IP address.
public sealed class SignInService(
    ILoginChallengeStore challenges,
    IUserSessionStore sessions,
    IAuthEventStore events,
    ISignInMailer mailer,
    IBotCheck botCheck,
    AccountService accounts,
    AuthSettings settings,
    TimeProvider time)
{
    public const int CodeLength = 6;
    // The Turnstile action of the code request; the web app renders the widget with it.
    public const string BotCheckAction = "sign-in";

    public async Task<Result<CodeSent>> RequestCodeAsync(
        string? emailAddress, string? returnUrl, string? botToken, CultureInfo culture, SignInRequest request,
        CancellationToken cancellationToken)
    {
        if (EmailAddresses.TryNormalize(emailAddress) is not { } email || returnUrl?.Length > LoginChallenge.MaxReturnUrlLength)
            return Result<CodeSent>.Failure(AppErrors.InvalidRequest);

        var now = time.GetUtcNow();
        if (!await botCheck.PassesAsync(botToken, BotCheckAction, request.IpAddress, cancellationToken))
            return await RefuseAsync<CodeSent>(email, request, now, AppErrors.SignInBotCheck, cancellationToken);
        if (await IsLockedAsync(email, now, cancellationToken))
            return await RefuseAsync<CodeSent>(email, request, now, AppErrors.SignInLocked, cancellationToken);

        var code = RandomNumberGenerator.GetInt32((int)Math.Pow(10, CodeLength)).ToString($"D{CodeLength}", CultureInfo.InvariantCulture);
        var (token, tokenHash) = UrlToken.Create();
        var id = Guid.NewGuid();
        var challenge = new LoginChallenge
        {
            Id = id,
            Email = email,
            CodeHash = HashCode(id, code),
            TokenHash = tokenHash,
            ReturnUrl = returnUrl,
            CreatedAtUtc = now,
            ExpiresAtUtc = now + settings.CodeLifetime
        };

        var created = await challenges.CreateAsync(challenge, settings, now, cancellationToken);
        if (created.Outcome != ChallengeRequestOutcome.Created)
            return await RefuseAsync<CodeSent>(email, request, now,
                created.Outcome == ChallengeRequestOutcome.TooSoon
                    ? AppErrors.SignInTooSoon with { RetryAfter = created.RetryAfter }
                    : AppErrors.SignInRateLimited,
                cancellationToken);

        try
        {
            await mailer.SendAsync(email, code, token, settings.CodeLifetime, culture, cancellationToken);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            // The mailer logs the cause; the person can ask again after the resend delay.
            await RecordAsync(AuthEventKind.CodeNotSent, email, null, request, now, cancellationToken);
            return Result<CodeSent>.Failure(AppErrors.EmailUnavailable);
        }

        await RecordAsync(AuthEventKind.CodeRequested, email, null, request, now, cancellationToken);
        return Result<CodeSent>.Success(new CodeSent(settings.ResendDelay, settings.CodeLifetime));
    }

    public async Task<Result<SignedIn>> VerifyCodeAsync(string? emailAddress, string? code, SignInRequest request, CancellationToken cancellationToken)
    {
        if (EmailAddresses.TryNormalize(emailAddress) is not { } email)
            return Result<SignedIn>.Failure(AppErrors.InvalidRequest);

        var now = time.GetUtcNow();
        if (await IsLockedAsync(email, now, cancellationToken))
            return await RefuseAsync<SignedIn>(email, request, now, AppErrors.SignInLocked, cancellationToken);

        var digits = code?.Trim();
        var challenge = await challenges.FindOpenAsync(email, now, cancellationToken);
        if (challenge is not null && digits is { Length: CodeLength } && digits.All(char.IsAsciiDigit))
        {
            var matches = CryptographicOperations.FixedTimeEquals(challenge.CodeHash, HashCode(challenge.Id, digits));
            var attempt = await challenges.AttemptAsync(challenge.Id, matches, settings.MaxAttemptsPerCode, now, cancellationToken);
            if (attempt.Outcome == ChallengeAttemptOutcome.Consumed)
                return await StartSessionAsync(attempt.Email!, attempt.ReturnUrl, request, now, cancellationToken);
        }

        // A wrong code, or one without an open request: both count toward locking the address.
        await RecordAsync(AuthEventKind.CodeRejected, email, null, request, now, cancellationToken);
        var (failures, _) = await events.SummarizeAsync(email, AuthEventKind.CodeRejected, now - TimeSpan.FromDays(1), cancellationToken);
        if (failures == settings.MaxFailedCodesPerAddress)
            await RecordAsync(AuthEventKind.AddressLocked, email, null, request, now, cancellationToken);
        return Result<SignedIn>.Failure(AppErrors.SignInCodeInvalid);
    }

    public async Task<Result<SignedIn>> VerifyLinkAsync(string? token, SignInRequest request, CancellationToken cancellationToken)
    {
        var now = time.GetUtcNow();
        if (token is null || UrlToken.TryHash(token) is not { } tokenHash)
        {
            await RecordAsync(AuthEventKind.LinkRejected, null, null, request, now, cancellationToken);
            return Result<SignedIn>.Failure(AppErrors.SignInLinkInvalid);
        }

        var attempt = await challenges.ConsumeTokenAsync(tokenHash, now, cancellationToken);
        if (attempt.Outcome == ChallengeAttemptOutcome.Consumed)
            return await StartSessionAsync(attempt.Email!, attempt.ReturnUrl, request, now, cancellationToken);

        await RecordAsync(AuthEventKind.LinkRejected, null, null, request, now, cancellationToken);
        return Result<SignedIn>.Failure(AppErrors.SignInLinkInvalid);
    }

    // The account of an open session, for every request; the session's last use is written at most
    // every SessionTouchInterval, and each write moves its expiry ahead, up to the absolute timeout.
    public async Task<AppUser?> FindSessionAccountAsync(Guid sessionId, CancellationToken cancellationToken)
    {
        var now = time.GetUtcNow();
        if (await sessions.FindOpenAsync(sessionId, now, cancellationToken) is not { } found)
            return null;

        var (session, user) = found;
        // Also for sessions whose stored expiry predates the absolute timeout or a shorter setting.
        if (now >= session.CreatedAtUtc + settings.SessionAbsoluteTimeout)
            return null;
        if (now - session.LastSeenAtUtc >= settings.SessionTouchInterval)
            await sessions.TouchAsync(sessionId, now, SessionExpiry(session.CreatedAtUtc, now), cancellationToken);
        return user;
    }

    public async Task SignOutAsync(Guid userId, Guid sessionId, SignInRequest request, CancellationToken cancellationToken)
    {
        var now = time.GetUtcNow();
        if (await sessions.RevokeAsync(userId, sessionId, now, cancellationToken))
            await RecordAsync(AuthEventKind.SignedOut, null, userId, request, now, cancellationToken);
    }

    // "Sign out everywhere else": every other device of the account.
    public async Task RevokeOtherSessionsAsync(Guid userId, Guid currentSessionId, SignInRequest request, CancellationToken cancellationToken)
    {
        var now = time.GetUtcNow();
        if (await sessions.RevokeAllAsync(userId, currentSessionId, now, cancellationToken) > 0)
            await RecordAsync(AuthEventKind.SessionsRevoked, null, userId, request, now, cancellationToken);
    }

    private async Task<Result<SignedIn>> StartSessionAsync(
        string email, string? returnUrl, SignInRequest request, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var account = await accounts.SignInAsync(email, cancellationToken);
        if (!account.IsSuccess)
        {
            await RecordAsync(AuthEventKind.AccountDisabled, email, null, request, now, cancellationToken);
            return Result<SignedIn>.Failure(account.Error);
        }

        var session = new UserSession
        {
            UserId = account.Value.Id,
            CreatedAtUtc = now,
            LastSeenAtUtc = now,
            ExpiresAtUtc = SessionExpiry(now, now)
        };
        await sessions.CreateAsync(session, cancellationToken);
        await RecordAsync(AuthEventKind.SignedIn, email, account.Value.Id, request, now, cancellationToken);
        return Result<SignedIn>.Success(new SignedIn(account.Value, session.Id, returnUrl));
    }

    private DateTimeOffset SessionExpiry(DateTimeOffset signedInAt, DateTimeOffset lastUse)
    {
        var idle = lastUse + settings.SessionIdleTimeout;
        var absolute = signedInAt + settings.SessionAbsoluteTimeout;
        return idle < absolute ? idle : absolute;
    }

    // Locked after too many wrong codes in 24 hours, until AddressLockDuration after the last one.
    private async Task<bool> IsLockedAsync(string email, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var (failures, latest) = await events.SummarizeAsync(email, AuthEventKind.CodeRejected, now - TimeSpan.FromDays(1), cancellationToken);
        return failures >= settings.MaxFailedCodesPerAddress && latest > now - settings.AddressLockDuration;
    }

    private async Task<Result<T>> RefuseAsync<T>(
        string email, SignInRequest request, DateTimeOffset now, AppError error, CancellationToken cancellationToken) where T : notnull
    {
        await RecordAsync(AuthEventKind.RequestRefused, email, null, request, now, cancellationToken);
        return Result<T>.Failure(error);
    }

    private Task RecordAsync(
        AuthEventKind kind, string? email, Guid? userId, SignInRequest request, DateTimeOffset now, CancellationToken cancellationToken) =>
        events.AddAsync(new AuthEvent { Kind = kind, Email = email, UserId = userId, IpAddress = request.IpAddress, OccurredAtUtc = now },
            cancellationToken);

    // Keyed and salted by the request, so a stolen database alone cannot test the million codes.
    private byte[] HashCode(Guid challengeId, string code) =>
        HMACSHA256.HashData(Encoding.UTF8.GetBytes(settings.CodeSecret!), Encoding.UTF8.GetBytes($"{challengeId:N}:{code}"));
}
