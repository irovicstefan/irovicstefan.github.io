namespace EventPlatform.Application.Features.Venues;

public static class VenuePermissions
{
    public static IReadOnlyList<VenueRole> ReadRoles { get; } = Array.AsReadOnly(new[] { VenueRole.Owner, VenueRole.Coordinator });
}
