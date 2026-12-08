namespace EventPlatform.Application.Features.Auth;

public enum ChallengeRequestOutcome
{
    Created,
    // Asked again before the resend delay; RetryAfter says when it is possible.
    TooSoon,
    // Too many codes for the address in 15 minutes or in a day.
    TooMany
}
