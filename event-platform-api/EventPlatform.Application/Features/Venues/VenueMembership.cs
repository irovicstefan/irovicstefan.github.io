namespace EventPlatform.Application.Features.Venues;

public sealed class VenueMembership
{
    public Guid VenueOrganizationId { get; init; }
    public Guid UserId { get; init; }
    public VenueRole Role { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTimeOffset CreatedAtUtc { get; init; }
}
