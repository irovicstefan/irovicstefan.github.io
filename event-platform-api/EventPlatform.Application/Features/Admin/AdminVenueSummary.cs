namespace EventPlatform.Application.Features.Admin;

public sealed record AdminVenueSummary(
    Guid Id,
    string Name,
    string City,
    bool IsActive,
    DateTimeOffset CreatedAtUtc,
    IReadOnlyList<AdminVenueOwner> Owners);
