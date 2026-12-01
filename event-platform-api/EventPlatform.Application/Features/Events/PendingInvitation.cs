namespace EventPlatform.Application.Features.Events;

// The handover invitation of an event. The token itself is shown only once, when it is issued.
public sealed record PendingInvitation(DateTimeOffset CreatedAtUtc, DateTimeOffset ExpiresAtUtc, string CreatedByName);
