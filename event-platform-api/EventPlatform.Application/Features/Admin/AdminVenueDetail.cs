namespace EventPlatform.Application.Features.Admin;

public sealed record AdminVenueDetail(
    Guid Id,
    string Name,
    string City,
    bool IsActive,
    DateTimeOffset CreatedAtUtc,
    // Events that are not deleted; a venue with events can be deactivated but not deleted.
    int EventCount,
    string? Address,
    string? Phone,
    string? Email,
    string? Description,
    string? ArrivalInfo);
