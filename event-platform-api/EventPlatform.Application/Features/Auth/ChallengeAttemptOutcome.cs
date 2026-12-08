namespace EventPlatform.Application.Features.Auth;

public enum ChallengeAttemptOutcome
{
    // The code or link was right; the request is used up.
    Consumed,
    // A wrong code; the request ends after too many.
    Rejected,
    // Expired, used, replaced or ended meanwhile.
    Gone
}
