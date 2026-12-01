namespace EventPlatform.Application.Features.Events;

// Events as their members see them (the event portal). Writes lock the event row first, like every
// other event write; false when the event does not exist or is deleted.
public interface IEventStore
{
    Task<IReadOnlyList<EventSummary>> ListAsync(Guid userId, CancellationToken cancellationToken);
    Task<EventSummary?> FindAsync(Guid userId, Guid eventId, CancellationToken cancellationToken);
    Task<bool> UpdateAsync(Guid eventId, string name, DateOnly date, CancellationToken cancellationToken);
    // Soft-deletes the event and revokes its pending invitations.
    Task<bool> DeleteAsync(Guid eventId, Guid actorId, DateTimeOffset now, CancellationToken cancellationToken);
}
