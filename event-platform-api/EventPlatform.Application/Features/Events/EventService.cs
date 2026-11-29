using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Events;

public sealed class EventService(IEventReader reader)
{
    public Task<IReadOnlyList<EventSummary>> ListAsync(Guid userId, CancellationToken cancellationToken) =>
        reader.ListAsync(userId, cancellationToken);

    public async Task<Result<EventSummary>> GetAsync(Guid userId, Guid eventId, CancellationToken cancellationToken)
    {
        var item = await reader.FindAsync(userId, eventId, cancellationToken);
        return item is null ? Result<EventSummary>.Failure(AppErrors.NotFound) : Result<EventSummary>.Success(item);
    }
}
