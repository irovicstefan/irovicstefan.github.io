namespace EventPlatform.Application.Features.Events;

// The handover invitation of an event and the address it was sent to. The token itself is shown only
// once, when it is issued; sending it again issues a new one.
public sealed record PendingInvitation(string Email, DateTimeOffset CreatedAtUtc, DateTimeOffset ExpiresAtUtc, string CreatedByName);
