namespace EventPlatform.Application.Features.Auth;

public sealed record ChallengeRequestResult(ChallengeRequestOutcome Outcome, TimeSpan? RetryAfter = null);
