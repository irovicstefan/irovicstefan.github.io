namespace EventPlatform.Application.Features.Events;

public sealed class EventMembership
{
    public Guid EventId { get; init; }
    public Guid UserId { get; init; }
    public EventRole Role { get; set; }
    public bool IsActive { get; set; } = true;
    public required DateTimeOffset CreatedAtUtc { get; init; }
}
