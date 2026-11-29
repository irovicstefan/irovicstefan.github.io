namespace EventPlatform.Application.Features.Venues;

public sealed class VenueOrganization
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public required string Name { get; set; }
    public required string City { get; set; }
    public DateTimeOffset CreatedAtUtc { get; init; }
}
