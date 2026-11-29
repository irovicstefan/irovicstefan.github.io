namespace EventPlatform.Application.Features.Events;

public sealed record EventSummary(Guid Id, string Name, DateOnly Date, EventRole Role);
