namespace EventPlatform.Application.Features.Events;

public static class EventPermissions
{
    public static IReadOnlyList<EventRole> ReadRoles { get; } = Array.AsReadOnly(new[] { EventRole.Owner, EventRole.Editor, EventRole.Viewer });
    // Name, date and deleting the event (EVT-09).
    public static IReadOnlyList<EventRole> ManageRoles { get; } = Array.AsReadOnly(new[] { EventRole.Owner });
}
