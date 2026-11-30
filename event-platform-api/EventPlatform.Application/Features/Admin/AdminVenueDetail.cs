namespace EventPlatform.Application.Features.Admin;

public sealed record AdminVenueDetail(
    Guid Id,
    string Name,
    string City,
    bool IsActive,
    DateTimeOffset CreatedAtUtc,
    IReadOnlyList<AdminVenueMember> Members);
