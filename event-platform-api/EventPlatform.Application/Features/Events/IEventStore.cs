namespace EventPlatform.Application.Features.Events;

// Events as their members see them (the event portal). Writes lock the event row first, like every
// other event write; false when the event does not exist or is deleted.
public interface IEventStore
{
    Task<IReadOnlyList<EventSummary>> ListAsync(Guid userId, CancellationToken cancellationToken);
    Task<EventSummary?> FindAsync(Guid userId, Guid eventId, CancellationToken cancellationToken);
    // Only the name: the date belongs to the venue, which may change it at the same time.
    Task<bool> RenameAsync(Guid eventId, string name, CancellationToken cancellationToken);
    // Soft-deletes the event and revokes its pending invitations.
    Task<bool> DeleteAsync(Guid eventId, Guid actorId, DateTimeOffset now, CancellationToken cancellationToken);
}
