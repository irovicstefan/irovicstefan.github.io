namespace EventPlatform.Application.Features.Events;

public sealed class Event
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public required string Name { get; set; }
    public DateOnly Date { get; set; }
    public DateTimeOffset CreatedAtUtc { get; init; }
}
