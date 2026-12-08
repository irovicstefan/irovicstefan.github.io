namespace EventPlatform.Api.Controllers.Auth;

// The same answer for every valid address (plan 16.8).
public sealed record CodeSentResponse(int ResendAfterSeconds, int ExpiresInSeconds);
