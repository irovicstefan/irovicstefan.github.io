using EventPlatform.Application.Features.Events;

namespace EventPlatform.Application.Features.Admin;

// An active event membership of an account: name and date only, no event content.
public sealed record AdminUserEvent(Guid Id, string Name, DateOnly Date, EventRole Role);
