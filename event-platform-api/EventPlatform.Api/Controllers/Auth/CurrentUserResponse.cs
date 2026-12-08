namespace EventPlatform.Api.Controllers.Auth;

// DisplayName is null until the person enters a name after the first sign-in (plan 16.8).
public sealed record CurrentUserResponse(Guid Id, string? DisplayName, string Email, bool CanAccessAdmin);
