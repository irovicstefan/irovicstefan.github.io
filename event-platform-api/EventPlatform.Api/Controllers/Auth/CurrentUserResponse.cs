namespace EventPlatform.Api.Controllers.Auth;

public sealed record CurrentUserResponse(Guid Id, string DisplayName, string Email, bool CanAccessAdmin);
