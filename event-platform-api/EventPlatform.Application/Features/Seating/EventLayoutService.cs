using EventPlatform.Application.Features.Halls;
using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Seating;

// The halls of an event, each as the event's own copy of the hall's scheme (plan 8.5 "Raspored
// događaja"). Callers authorize first:
// - venue routes pass the venue id: the venue team reads the layouts; the owners add and remove halls,
//   change a hall's scheme (move, add and remove tables, change their most seats), copy the hall's
//   scheme again (its newer scheme, or the same one to reset the event's changes) and mark tables unused;
// - admin routes pass null and may do the same for every venue;
// - event routes pass null after checking the membership: every member reads the layouts; owners and
//   editors mark tables unused and name them for the event.
// Both sides change the same layouts. The venue's scheme saves carry the layout's version, so a save
// based on an older layout is refused instead of overwriting a change made meanwhile. Guests seated at
// the tables keep them (IEventLayoutStore): a hall with guests is not copied again or removed
// (EVENT_LAYOUT_HAS_GUESTS), a table with guests keeps its place in the event (TABLE_HAS_GUESTS). Every
// change answers with all halls of the event.
public sealed class EventLayoutService(IEventLayoutStore store, HallLimits limits, TimeProvider time)
{
    public async Task<Result<EventLayouts>> GetAsync(Guid eventId, Guid? venueId, CancellationToken cancellationToken) =>
        await store.FindAsync(eventId, venueId, limits.ItemsPerHall, cancellationToken) is { } layouts
            ? Result<EventLayouts>.Success(layouts)
            : Result<EventLayouts>.Failure(AppErrors.NotFound);

    // A hall the event already has is a conflict (EVENT_LAYOUT_CHANGED): the caller's view is old.
    public async Task<Result<EventLayouts>> AddHallAsync(
        Guid eventId, Guid? venueId, Guid hallId, Guid actorId, CancellationToken cancellationToken) =>
        await ApplyAsync(eventId, venueId,
            await store.AddHallAsync(eventId, venueId, hallId, actorId, time.GetUtcNow(), cancellationToken), cancellationToken);

    // The venue saved the hall's scheme after the copy: the event takes it again.
    public async Task<Result<EventLayouts>> RetakeAsync(
        Guid eventId, Guid? venueId, Guid layoutId, int version, Guid actorId, CancellationToken cancellationToken) =>
        await ApplyAsync(eventId, venueId,
            await store.RetakeAsync(eventId, venueId, layoutId, version, actorId, time.GetUtcNow(), cancellationToken), cancellationToken);

    public async Task<Result<EventLayouts>> SaveAsync(
        Guid eventId, Guid? venueId, Guid layoutId, int version, int columns, int rows, IReadOnlyList<HallLayoutItem> items,
        Guid actorId, CancellationToken cancellationToken)
    {
        if (HallLayoutRules.TryNormalize(columns, rows, items, limits.ItemsPerHall) is not { } normalized)
            return Result<EventLayouts>.Failure(AppErrors.InvalidRequest);

        var change = await store.SaveAsync(eventId, venueId, layoutId, version, columns, rows, normalized, actorId, time.GetUtcNow(),
            cancellationToken);
        return await ApplyAsync(eventId, venueId, change, cancellationToken);
    }

    public async Task<Result<EventLayouts>> RemoveAsync(
        Guid eventId, Guid? venueId, Guid layoutId, Guid actorId, CancellationToken cancellationToken) =>
        await ApplyAsync(eventId, venueId,
            await store.RemoveAsync(eventId, venueId, layoutId, actorId, time.GetUtcNow(), cancellationToken), cancellationToken);

    // "We do not use it", and back; for the organizer and the venue.
    public async Task<Result<EventLayouts>> SetTableUnusedAsync(
        Guid eventId, Guid? venueId, Guid tableId, bool isUnused, CancellationToken cancellationToken) =>
        await ApplyAsync(eventId, venueId,
            await store.SetTableUnusedAsync(eventId, venueId, tableId, isUnused, cancellationToken), cancellationToken);

    // The organizer's name of a table for this event; blank removes it. The venue keeps its label.
    public async Task<Result<EventLayouts>> SetTableNameAsync(
        Guid eventId, Guid tableId, string? name, CancellationToken cancellationToken)
    {
        if (!EventLayoutItem.TryNormalizeName(ref name))
            return Result<EventLayouts>.Failure(AppErrors.InvalidRequest);

        return await store.SetTableNameAsync(eventId, tableId, name, cancellationToken)
            ? await GetAsync(eventId, null, cancellationToken)
            : Result<EventLayouts>.Failure(AppErrors.NotFound);
    }

    private async Task<Result<EventLayouts>> ApplyAsync(
        Guid eventId, Guid? venueId, EventLayoutChange change, CancellationToken cancellationToken) =>
        change switch
        {
            EventLayoutChange.Done => await GetAsync(eventId, venueId, cancellationToken),
            EventLayoutChange.Changed => Result<EventLayouts>.Failure(AppErrors.EventLayoutChanged),
            EventLayoutChange.LayoutHasGuests => Result<EventLayouts>.Failure(AppErrors.EventLayoutHasGuests),
            EventLayoutChange.TableHasGuests => Result<EventLayouts>.Failure(AppErrors.TableHasGuests),
            _ => Result<EventLayouts>.Failure(AppErrors.NotFound)
        };
}
