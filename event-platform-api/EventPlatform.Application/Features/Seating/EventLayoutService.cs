using EventPlatform.Application.Features.Halls;
using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Seating;

// The event's own copy of a hall scheme (plan 8.5 "Raspored događaja"). Callers authorize first:
// - venue routes pass the venue id: the venue team reads the layout; the owners choose the hall, change
//   the scheme (move, add and remove tables, change their most seats) and mark tables unused;
// - admin routes pass null and may do the same for every venue;
// - event routes pass null after checking the membership: every member reads the layout; owners and
//   editors mark tables unused and name them for the event.
// Both sides change the same layout. The venue's scheme saves carry the version, so a save based on an
// older layout is refused instead of overwriting a change made meanwhile.
public sealed class EventLayoutService(IEventLayoutStore store, HallLimits limits, TimeProvider time)
{
    public async Task<Result<EventLayoutDetail>> GetAsync(Guid eventId, Guid? venueId, CancellationToken cancellationToken) =>
        await store.FindAsync(eventId, venueId, limits.ItemsPerHall, cancellationToken) is { } layout
            ? Result<EventLayoutDetail>.Success(layout)
            : Result<EventLayoutDetail>.Failure(AppErrors.NotFound);

    // Chooses the event's hall, or takes the scheme of the same hall again after the venue changed it.
    public async Task<Result<EventLayoutDetail>> CopyHallAsync(
        Guid eventId, Guid? venueId, Guid hallId, int? version, Guid actorId, CancellationToken cancellationToken)
    {
        var change = await store.CopyHallAsync(eventId, venueId, hallId, version, actorId, time.GetUtcNow(), cancellationToken);
        return await ApplyAsync(eventId, venueId, change, cancellationToken);
    }

    public async Task<Result<EventLayoutDetail>> SaveAsync(
        Guid eventId, Guid? venueId, int version, int columns, int rows, IReadOnlyList<HallLayoutItem> items, Guid actorId,
        CancellationToken cancellationToken)
    {
        if (HallLayoutRules.TryNormalize(columns, rows, items, limits.ItemsPerHall) is not { } normalized)
            return Result<EventLayoutDetail>.Failure(AppErrors.InvalidRequest);

        var change = await store.SaveAsync(eventId, venueId, version, columns, rows, normalized, actorId, time.GetUtcNow(), cancellationToken);
        return await ApplyAsync(eventId, venueId, change, cancellationToken);
    }

    // "We do not use it", and back; for the organizer and the venue.
    public async Task<Result<EventLayoutDetail>> SetTableUnusedAsync(
        Guid eventId, Guid? venueId, Guid tableId, bool isUnused, CancellationToken cancellationToken) =>
        await store.SetTableUnusedAsync(eventId, venueId, tableId, isUnused, cancellationToken)
            ? await GetAsync(eventId, venueId, cancellationToken)
            : Result<EventLayoutDetail>.Failure(AppErrors.NotFound);

    // The organizer's name of a table for this event; blank removes it. The venue keeps its label.
    public async Task<Result<EventLayoutDetail>> SetTableNameAsync(
        Guid eventId, Guid tableId, string? name, CancellationToken cancellationToken)
    {
        if (!EventLayoutItem.TryNormalizeName(ref name))
            return Result<EventLayoutDetail>.Failure(AppErrors.InvalidRequest);

        return await store.SetTableNameAsync(eventId, tableId, name, cancellationToken)
            ? await GetAsync(eventId, null, cancellationToken)
            : Result<EventLayoutDetail>.Failure(AppErrors.NotFound);
    }

    private async Task<Result<EventLayoutDetail>> ApplyAsync(
        Guid eventId, Guid? venueId, EventLayoutChange change, CancellationToken cancellationToken) =>
        change switch
        {
            EventLayoutChange.Done => await GetAsync(eventId, venueId, cancellationToken),
            EventLayoutChange.Changed => Result<EventLayoutDetail>.Failure(AppErrors.EventLayoutChanged),
            _ => Result<EventLayoutDetail>.Failure(AppErrors.NotFound)
        };
}
