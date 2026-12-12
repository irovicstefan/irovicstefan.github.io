using EventPlatform.Application.Features.Invitations;

namespace EventPlatform.Application.Features.Events;

// `venueId` limits every call to the events of one venue; null (platform admin) allows all venue events.
// Writes lock the event row first, like accepting an invitation, so they serialize with it.
public interface IVenueEventStore
{
    Task<IReadOnlyList<VenueEvent>> ListAsync(Guid? venueId, DateTimeOffset now, CancellationToken cancellationToken);
    Task<VenueEvent?> FindAsync(Guid eventId, Guid? venueId, DateTimeOffset now, CancellationToken cancellationToken);
    // Creates the draft with a copy of each given hall's scheme; without halls, of the venue's only hall.
    // VenueUnavailable when the venue does not exist, is deactivated or deleted; HallNotFound when a
    // hall is not one of the venue's.
    Task<EventDraftChange> CreateAsync(Event item, IReadOnlyList<Guid> hallIds, CancellationToken cancellationToken);
    // The date stays with the venue; the name only until an organizer owns the event (HasOwner when it
    // would change). A null name keeps the saved one.
    Task<EventDraftChange> UpdateAsync(Guid eventId, Guid? venueId, string? name, DateOnly date, CancellationToken cancellationToken);
    // The date change email to the event's active owners; null when the event is not found. Without an
    // owner the address list is empty.
    Task<EventDateNotice?> FindDateNoticeAsync(Guid eventId, DateOnly previousDate, CancellationToken cancellationToken);
    // Soft-deletes the event, with or without an owner, and revokes its pending invitations.
    Task<EventDraftChange> DeleteAsync(Guid eventId, Guid? venueId, Guid actorId, DateTimeOffset now, CancellationToken cancellationToken);
    // Replaces the event's pending owner invitation, so only the newest link works. Requires an active venue.
    Task<EventDraftChange> IssueOwnerInvitationAsync(Guid? venueId, Invitation invitation, CancellationToken cancellationToken);
    // False when the event is not found.
    Task<bool> RevokeOwnerInvitationAsync(Guid eventId, Guid? venueId, DateTimeOffset now, CancellationToken cancellationToken);
}
