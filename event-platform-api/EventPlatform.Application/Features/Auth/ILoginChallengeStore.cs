namespace EventPlatform.Application.Features.Auth;

// Sign-in requests (plan 16.8). Requests for one address are serialized, so the limits hold under
// concurrent requests; every attempt locks the request row, so a code is consumed at most once.
public interface ILoginChallengeStore
{
    // Checks the resend delay and the per-address limits, ends the address's open requests and stores
    // the new one.
    Task<ChallengeRequestResult> CreateAsync(LoginChallenge challenge, AuthSettings limits, DateTimeOffset now, CancellationToken cancellationToken);
    // The open request of an address (not used, ended or expired); its id keys the code hash.
    Task<LoginChallenge?> FindOpenAsync(string email, DateTimeOffset now, CancellationToken cancellationToken);
    // Consumes the request when the code matched, otherwise counts a wrong code and ends the request
    // after `maxAttempts`.
    Task<ChallengeAttemptResult> AttemptAsync(Guid challengeId, bool codeMatches, int maxAttempts, DateTimeOffset now, CancellationToken cancellationToken);
    // Consumes the open request of a link token.
    Task<ChallengeAttemptResult> ConsumeTokenAsync(byte[] tokenHash, DateTimeOffset now, CancellationToken cancellationToken);
}
