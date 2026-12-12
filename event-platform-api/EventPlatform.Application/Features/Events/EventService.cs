using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Events;

// The event portal for the event's members. Callers authorize first: renaming and deleting the event
// belong to its owner (plan 8.3 EVT-09). The date is agreed with the venue, which changes it (plan 19.1).
public sealed class EventService(IEventStore store, TimeProvider time)
{
    public Task<IReadOnlyList<EventSummary>> ListAsync(Guid userId, CancellationToken cancellationToken) =>
        store.ListAsync(userId, cancellationToken);

    public async Task<Result<EventSummary>> GetAsync(Guid userId, Guid eventId, CancellationToken cancellationToken)
    {
        var item = await store.FindAsync(userId, eventId, cancellationToken);
        return item is null ? Result<EventSummary>.Failure(AppErrors.NotFound) : Result<EventSummary>.Success(item);
    }

    public async Task<Result<EventSummary>> RenameAsync(Guid userId, Guid eventId, string name, CancellationToken cancellationToken)
    {
        if (await store.FindAsync(userId, eventId, cancellationToken) is not { } saved)
            return Result<EventSummary>.Failure(AppErrors.NotFound);
        if (!Event.TryNormalize(ref name, saved.Date, saved.Date, time.GetUtcNow()))
            return Result<EventSummary>.Failure(AppErrors.InvalidRequest);

        return await store.RenameAsync(eventId, name, cancellationToken)
            ? await GetAsync(userId, eventId, cancellationToken)
            : Result<EventSummary>.Failure(AppErrors.NotFound);
    }

    public async Task<Result> DeleteAsync(Guid eventId, Guid actorId, CancellationToken cancellationToken) =>
        await store.DeleteAsync(eventId, actorId, time.GetUtcNow(), cancellationToken)
            ? Result.Success()
            : Result.Failure(AppErrors.NotFound);
}
