namespace EventPlatform.Application.Features.Venues;

public sealed record VenueSummary(Guid Id, string Name, string City, VenueRole Role);
