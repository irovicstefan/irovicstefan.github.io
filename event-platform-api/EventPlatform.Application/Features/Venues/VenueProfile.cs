namespace EventPlatform.Application.Features.Venues;

// A venue as its team and the organizers of its events see it (plan 8.2 VEN-01).
public sealed record VenueProfile(
    Guid Id, string Name, string City, string? Address, string? Phone, string? Email, string? Description, string? ArrivalInfo);
