using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Venues;

namespace EventPlatform.Application.Features.Invitations;

// What the invitation page shows before signing in. Details only while the invitation is pending:
// a used, revoked or expired link no longer reveals anything. An event invitation has `EventRole`, a
// venue invitation `VenueRole`. `InvitedByName` is set for invitations from a team (collaborators of
// an event, a venue team); the handover of an event from its venue has none. `MaskedEmail` hints at
// the invited address without revealing it; `ForCurrentAccount` says whether the signed-in account
// may accept the invitation (null when no one is signed in).
public sealed record InvitationPreview(
    InvitationStatus Status,
    DateTimeOffset ExpiresAtUtc,
    string? EventName,
    DateOnly? EventDate,
    string? VenueName,
    EventRole? EventRole,
    VenueRole? VenueRole,
    string? InvitedByName,
    string? MaskedEmail,
    bool? ForCurrentAccount);
