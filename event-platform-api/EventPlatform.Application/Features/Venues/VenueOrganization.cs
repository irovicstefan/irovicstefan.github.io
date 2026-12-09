using EventPlatform.Application.Common;

namespace EventPlatform.Application.Features.Venues;

public sealed class VenueOrganization : ISoftDeletable
{
    public const int MaxNameLength = 200;
    public const int MaxCityLength = 120;
    public const int MaxAddressLength = 300;
    public const int MaxPhoneLength = 40;
    public const int MaxEmailLength = 254;
    public const int MaxDescriptionLength = 1000;
    public const int MaxArrivalInfoLength = 1000;

    public Guid Id { get; init; } = Guid.NewGuid();
    public required string Name { get; set; }
    public required string City { get; set; }
    // Profile for organizers (plan 8.2 VEN-01). The MVP keeps the one location of a venue on the venue
    // itself, like its city; a separate VenueLocation comes with a second location (plan 6.2).
    public string? Address { get; set; }
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public string? Description { get; set; }
    // How to get there and where to park.
    public string? ArrivalInfo { get; set; }
    public bool IsActive { get; set; } = true;
    public required DateTimeOffset CreatedAtUtc { get; init; }
    public DateTimeOffset? DeletedAtUtc { get; init; }
    public Guid? DeletedByUserId { get; init; }
}
