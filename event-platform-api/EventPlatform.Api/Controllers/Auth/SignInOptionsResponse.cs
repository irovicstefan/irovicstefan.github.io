namespace EventPlatform.Api.Controllers.Auth;

// What the sign-in page needs: the Turnstile site key (null when the bot check is off) and the code length.
public sealed record SignInOptionsResponse(string? TurnstileSiteKey, int CodeLength);
