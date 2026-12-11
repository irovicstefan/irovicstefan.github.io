namespace EventPlatform.Application.Features.Events;

public static class EventPermissions
{
    public static IReadOnlyList<EventRole> ReadRoles { get; } = Array.AsReadOnly(new[] { EventRole.Owner, EventRole.Editor, EventRole.Viewer });
    // The seating plan: tables unused and named for the event (plan 8.5), later the guests seated at them.
    public static IReadOnlyList<EventRole> EditRoles { get; } = Array.AsReadOnly(new[] { EventRole.Owner, EventRole.Editor });
    // Name, date and deleting the event (EVT-09).
    public static IReadOnlyList<EventRole> ManageRoles { get; } = Array.AsReadOnly(new[] { EventRole.Owner });
}
