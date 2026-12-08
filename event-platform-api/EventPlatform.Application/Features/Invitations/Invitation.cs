using EventPlatform.Application.Common;
using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Venues;

namespace EventPlatform.Application.Features.Invitations;

// A revocable, expiring link that grants one role (plan 17.2 AccessToken / Invitation). Generic on
// purpose (plan 19.1): it targets an event now and a venue later (coordinators, VEN-12); the
// database allows exactly one target. Only the SHA-256 hash of the token is stored.
public sealed class Invitation
{
    // Every link is valid for 14 days and works once (plan 19.1).
    public static readonly TimeSpan Lifetime = TimeSpan.FromDays(14);

    public Guid Id { get; init; } = Guid.NewGuid();
    public required byte[] TokenHash { get; init; }
    public Guid? EventId { get; init; }
    public EventRole? EventRole { get; init; }
    public Guid? VenueOrganizationId { get; init; }
    public VenueRole? VenueRole { get; init; }
    public Guid CreatedByUserId { get; init; }
    public DateTimeOffset CreatedAtUtc { get; init; }
    public DateTimeOffset ExpiresAtUtc { get; init; }
    public DateTimeOffset? AcceptedAtUtc { get; set; }
    public Guid? AcceptedByUserId { get; set; }
    public DateTimeOffset? RevokedAtUtc { get; set; }

    // A new invitation into an event and its token; only the token's hash is stored.
    public static (string Token, Invitation Invitation) ForEvent(Guid eventId, EventRole role, Guid createdByUserId, DateTimeOffset now)
    {
        var (token, hash) = UrlToken.Create();
        return (token, new Invitation
        {
            TokenHash = hash, EventId = eventId, EventRole = role,
            CreatedByUserId = createdByUserId, CreatedAtUtc = now, ExpiresAtUtc = now + Lifetime
        });
    }

    // A new invitation into a venue team and its token; only the token's hash is stored.
    public static (string Token, Invitation Invitation) ForVenue(Guid venueId, VenueRole role, Guid createdByUserId, DateTimeOffset now)
    {
        var (token, hash) = UrlToken.Create();
        return (token, new Invitation
        {
            TokenHash = hash, VenueOrganizationId = venueId, VenueRole = role,
            CreatedByUserId = createdByUserId, CreatedAtUtc = now, ExpiresAtUtc = now + Lifetime
        });
    }

    public InvitationStatus StatusAt(DateTimeOffset now) =>
        AcceptedAtUtc is not null ? InvitationStatus.Accepted
        : RevokedAtUtc is not null ? InvitationStatus.Revoked
        : ExpiresAtUtc <= now ? InvitationStatus.Expired
        : InvitationStatus.Pending;
}
