namespace EventPlatform.Api.Controllers.Auth;

// What the sign-in page needs: the Turnstile site key (null when the bot check is off), the Turnstile
// action the widget must be rendered with, and the code length.
public sealed record SignInOptionsResponse(string? TurnstileSiteKey, string TurnstileAction, int CodeLength);
