namespace EventPlatform.Application.Features.Auth;

// Email and ReturnUrl of the request, when it was consumed.
public sealed record ChallengeAttemptResult(ChallengeAttemptOutcome Outcome, string? Email = null, string? ReturnUrl = null);
