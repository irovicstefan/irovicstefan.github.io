namespace EventPlatform.Application.Features.Events;

public sealed record EventOrganizer(Guid UserId, string DisplayName, string Email);
