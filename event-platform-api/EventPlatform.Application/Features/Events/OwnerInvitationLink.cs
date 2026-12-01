namespace EventPlatform.Application.Features.Events;

public sealed record OwnerInvitationLink(string Token, DateTimeOffset ExpiresAtUtc);
