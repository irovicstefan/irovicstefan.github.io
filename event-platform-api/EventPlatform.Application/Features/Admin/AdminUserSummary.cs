namespace EventPlatform.Application.Features.Admin;

// VenueCount and EventCount: active memberships, as a quick overview of what the account can open.
public sealed record AdminUserSummary(
    Guid Id,
    string DisplayName,
    string Email,
    bool IsActive,
    bool IsAdmin,
    string SignInMethod,
    int VenueCount,
    int EventCount);
