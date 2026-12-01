using EventPlatform.Application.Common;

namespace EventPlatform.Application.Features.Venues;

public sealed class VenueOrganization : ISoftDeletable
{
    public const int MaxNameLength = 200;
    public const int MaxCityLength = 120;

    public Guid Id { get; init; } = Guid.NewGuid();
    public required string Name { get; set; }
    public required string City { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTimeOffset CreatedAtUtc { get; init; }
    public DateTimeOffset? DeletedAtUtc { get; init; }
    public Guid? DeletedByUserId { get; init; }
}
