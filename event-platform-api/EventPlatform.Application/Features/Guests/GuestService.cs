using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Guests;

// The guest list of an event (plan 8.4, P1-09). Callers authorize first: every member of the event reads
// it, owners and editors change it; the venue and the admin read only its totals (plan 8.2). Every change
// answers with the whole list, so the counts always match what the team sees.
public sealed class GuestService(IGuestStore store, GuestLimits limits, TimeProvider time)
{
    public async Task<Result<GuestList>> GetAsync(Guid eventId, CancellationToken cancellationToken) =>
        await store.ListAsync(eventId, null, cancellationToken) is { } guests
            ? Result<GuestList>.Success(ToList(eventId, guests))
            : Result<GuestList>.Failure(AppErrors.NotFound);

    // `venueId` scopes the event to the venue (null for the admin).
    public async Task<Result<GuestTotals>> GetTotalsAsync(Guid eventId, Guid? venueId, CancellationToken cancellationToken) =>
        await store.ListAsync(eventId, venueId, cancellationToken) is { } guests
            ? Result<GuestTotals>.Success(GuestTotals.Of(GuestCounts.Of(guests)))
            : Result<GuestTotals>.Failure(AppErrors.NotFound);

    public async Task<Result<GuestList>> CreateAsync(Guid eventId, GuestDetails details, CancellationToken cancellationToken)
    {
        if (details.TryNormalize() is not { } normalized)
            return Result<GuestList>.Failure(AppErrors.InvalidRequest);

        var guest = new Guest { EventId = eventId, Name = normalized.Name!, CreatedAtUtc = time.GetUtcNow() };
        normalized.ApplyTo(guest);
        return await ApplyAsync(eventId, await store.CreateAsync(guest, limits.GuestsPerEvent, cancellationToken), cancellationToken);
    }

    // The last save wins: a guest is one row, edited by one person at a time in practice.
    public async Task<Result<GuestList>> UpdateAsync(
        Guid eventId, Guid guestId, GuestDetails details, CancellationToken cancellationToken) =>
        details.TryNormalize() is { } normalized
            ? await ApplyAsync(eventId, await store.UpdateAsync(eventId, guestId, normalized, cancellationToken), cancellationToken)
            : Result<GuestList>.Failure(AppErrors.InvalidRequest);

    // For one or several guests at once; guests removed meanwhile are skipped. Guests no longer coming lose
    // their table.
    public async Task<Result<GuestList>> SetStatusAsync(
        Guid eventId, IReadOnlyList<Guid> guestIds, GuestStatus status, CancellationToken cancellationToken) =>
        CheckIds(guestIds) is { } ids && Enum.IsDefined(status)
            ? await ApplyAsync(eventId, await store.SetStatusAsync(eventId, ids, status, cancellationToken), cancellationToken)
            : Result<GuestList>.Failure(AppErrors.InvalidRequest);

    // One meal for one or several guests (e.g. "standard" for most of the list); without a meal the menu is
    // "not chosen". The note of an "other" meal stays only for guests who keep "other".
    public async Task<Result<GuestList>> SetMealAsync(
        Guid eventId, IReadOnlyList<Guid> guestIds, bool needsMeal, GuestMeal meal, CancellationToken cancellationToken) =>
        CheckIds(guestIds) is { } ids && Enum.IsDefined(meal)
            ? await ApplyAsync(eventId,
                await store.SetMealAsync(eventId, ids, needsMeal, needsMeal ? meal : GuestMeal.NotChosen, cancellationToken),
                cancellationToken)
            : Result<GuestList>.Failure(AppErrors.InvalidRequest);

    // Seats one or several guests at a table of one of the event's halls, or takes them off their table
    // (`tableId` null); moving is seating at another table. A table over its most seats is allowed: the
    // organizer sees the warning and decides (plan 8.5). Guests who are not coming are skipped, as they
    // have no table; an unused table is refused (TABLE_UNUSED), another event's table is not found.
    public async Task<Result<GuestList>> SetTableAsync(
        Guid eventId, IReadOnlyList<Guid> guestIds, Guid? tableId, CancellationToken cancellationToken) =>
        CheckIds(guestIds) is { } ids && tableId != Guid.Empty
            ? await ApplyAsync(eventId, await store.SetTableAsync(eventId, ids, tableId, cancellationToken), cancellationToken)
            : Result<GuestList>.Failure(AppErrors.InvalidRequest);

    // Logical, like every deletion (plan 17.3); guests removed meanwhile are skipped.
    public async Task<Result<GuestList>> DeleteAsync(
        Guid eventId, IReadOnlyList<Guid> guestIds, Guid actorId, CancellationToken cancellationToken) =>
        CheckIds(guestIds) is { } ids
            ? await ApplyAsync(eventId, await store.DeleteAsync(eventId, ids, actorId, time.GetUtcNow(), cancellationToken), cancellationToken)
            : Result<GuestList>.Failure(AppErrors.InvalidRequest);

    private IReadOnlyCollection<Guid>? CheckIds(IReadOnlyList<Guid> guestIds)
    {
        var ids = guestIds.Where(id => id != Guid.Empty).ToHashSet();
        return ids.Count > 0 && ids.Count <= limits.GuestsPerEvent ? ids : null;
    }

    private async Task<Result<GuestList>> ApplyAsync(Guid eventId, GuestChange change, CancellationToken cancellationToken) =>
        change switch
        {
            GuestChange.Done => await GetAsync(eventId, cancellationToken),
            GuestChange.LimitReached => Result<GuestList>.Failure(AppErrors.GuestLimitReached),
            GuestChange.TableUnused => Result<GuestList>.Failure(AppErrors.TableUnused),
            _ => Result<GuestList>.Failure(AppErrors.NotFound)
        };

    // By name in the request's language, so "Čolić" sorts after "Cvetić" in Serbian.
    private GuestList ToList(Guid eventId, IReadOnlyCollection<Guest> guests) =>
        new(eventId,
            guests
                .OrderBy(guest => guest.Name, StringComparer.CurrentCultureIgnoreCase)
                .ThenBy(guest => guest.CreatedAtUtc)
                .Select(guest => new GuestEntry(guest.Id, guest.Name, guest.Category, guest.Status, guest.NeedsSeat, guest.NeedsMeal,
                    guest.Meal, guest.MealNote, guest.VenueNote, guest.PrivateNote, guest.TableId))
                .ToList(),
            GuestCounts.Of(guests),
            limits.GuestsPerEvent);
}
