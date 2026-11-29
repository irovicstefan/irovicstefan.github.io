namespace EventPlatform.Application.Features.Auth;

public sealed record ExternalIdentity(string Issuer, string Subject, string? Email, bool EmailVerified, string? DisplayName);
