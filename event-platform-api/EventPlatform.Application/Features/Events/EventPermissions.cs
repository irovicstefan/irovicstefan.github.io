namespace EventPlatform.Application.Features.Events;

public static class EventPermissions
{
    public static IReadOnlyList<EventRole> ReadRoles { get; } = Array.AsReadOnly(new[] { EventRole.Owner, EventRole.Editor, EventRole.Viewer });
}
