namespace EventPlatform.Application.Features.Admin;

public sealed record AdminUserDetail(
    Guid Id,
    string DisplayName,
    string Email,
    string SignInMethod,
    bool IsActive,
    bool IsAdmin,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset LastSignInAtUtc,
    IReadOnlyList<AdminUserVenue> Venues,
    IReadOnlyList<AdminUserEvent> Events);
