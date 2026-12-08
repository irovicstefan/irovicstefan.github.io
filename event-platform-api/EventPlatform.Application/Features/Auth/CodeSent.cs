namespace EventPlatform.Application.Features.Auth;

// The same answer whether or not the address has an account (plan 16.8).
public sealed record CodeSent(TimeSpan ResendAfter, TimeSpan ExpiresIn);
