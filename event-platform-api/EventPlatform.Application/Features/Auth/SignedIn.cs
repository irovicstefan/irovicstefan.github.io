namespace EventPlatform.Application.Features.Auth;

// A new session; ReturnUrl is where the sign-in was asked from.
public sealed record SignedIn(AppUser User, Guid SessionId, string? ReturnUrl);
