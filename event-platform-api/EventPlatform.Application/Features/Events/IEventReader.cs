namespace EventPlatform.Application.Features.Events;

public interface IEventReader
{
    Task<IReadOnlyList<EventSummary>> ListAsync(Guid userId, CancellationToken cancellationToken);
    Task<EventSummary?> FindAsync(Guid userId, Guid eventId, CancellationToken cancellationToken);
}
