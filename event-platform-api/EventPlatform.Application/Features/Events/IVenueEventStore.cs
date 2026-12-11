using EventPlatform.Application.Features.Invitations;

namespace EventPlatform.Application.Features.Events;

// `venueId` limits every call to the events of one venue; null (platform admin) allows all venue events.
// Writes lock the event row first, like accepting an invitation, so they serialize with it.
public interface IVenueEventStore
{
    Task<IReadOnlyList<VenueEvent>> ListAsync(Guid? venueId, DateTimeOffset now, CancellationToken cancellationToken);
    Task<VenueEvent?> FindAsync(Guid eventId, Guid? venueId, DateTimeOffset now, CancellationToken cancellationToken);
    // Creates the draft with a copy of the hall's scheme: the given hall, or the only hall of the venue.
    // VenueUnavailable when the venue does not exist, is deactivated or deleted.
    Task<EventDraftChange> CreateAsync(Event item, Guid? hallId, CancellationToken cancellationToken);
    // Name and date belong to the venue only until an organizer owns the event (HasOwner).
    Task<EventDraftChange> UpdateAsync(Guid eventId, Guid? venueId, string name, DateOnly date, CancellationToken cancellationToken);
    // Soft-deletes the event, with or without an owner, and revokes its pending invitations.
    Task<EventDraftChange> DeleteAsync(Guid eventId, Guid? venueId, Guid actorId, DateTimeOffset now, CancellationToken cancellationToken);
    // Replaces the event's pending owner invitation, so only the newest link works. Requires an active venue.
    Task<EventDraftChange> IssueOwnerInvitationAsync(Guid? venueId, Invitation invitation, CancellationToken cancellationToken);
    // False when the event is not found.
    Task<bool> RevokeOwnerInvitationAsync(Guid eventId, Guid? venueId, DateTimeOffset now, CancellationToken cancellationToken);
}
