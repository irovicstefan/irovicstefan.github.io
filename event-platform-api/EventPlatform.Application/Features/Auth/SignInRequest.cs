namespace EventPlatform.Application.Features.Auth;

// Who asks to sign in: the request's address, for the limits and the sign-in record.
public sealed record SignInRequest(string? IpAddress);
