namespace EventPlatform.Application.Features.Venues;

public static class VenuePermissions
{
    public static IReadOnlyList<VenueRole> ReadRoles { get; } = Array.AsReadOnly(new[] { VenueRole.Owner, VenueRole.Coordinator });
    // Creating event drafts and inviting organizers (plan 5.2).
    public static IReadOnlyList<VenueRole> ManageRoles { get; } = Array.AsReadOnly(new[] { VenueRole.Owner });
}
