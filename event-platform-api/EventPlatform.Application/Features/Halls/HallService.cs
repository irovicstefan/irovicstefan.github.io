using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Halls;

// Halls and their schemes (plan 8.2 VEN-04, 8.5). Callers authorize first: the venue team reads
// them, venue owners and the platform admin change them.
public sealed class HallService(IHallStore store, HallLimits limits, TimeProvider time)
{
    public async Task<Result<IReadOnlyList<HallSummary>>> ListAsync(Guid venueId, CancellationToken cancellationToken) =>
        await store.ListAsync(venueId, cancellationToken) is { } halls
            ? Result<IReadOnlyList<HallSummary>>.Success(halls)
            : Result<IReadOnlyList<HallSummary>>.Failure(AppErrors.NotFound);

    public async Task<Result<HallDetail>> GetAsync(Guid venueId, Guid hallId, CancellationToken cancellationToken) =>
        await store.FindAsync(venueId, hallId, limits.ItemsPerHall, cancellationToken) is { } hall
            ? Result<HallDetail>.Success(hall)
            : Result<HallDetail>.Failure(AppErrors.NotFound);

    // A new hall starts with an empty grid of the given size.
    public async Task<Result<HallDetail>> CreateAsync(
        Guid venueId, string? name, string? level, bool isStepFree, string? notes, int columns, int rows,
        CancellationToken cancellationToken)
    {
        if (HallDetails.TryNormalize(name, level, isStepFree, notes) is not { } details || !HallLayoutRules.IsValidGrid(columns, rows))
            return Result<HallDetail>.Failure(AppErrors.InvalidRequest);

        var hall = new Hall { VenueOrganizationId = venueId, Name = details.Name, Columns = columns, Rows = rows, CreatedAtUtc = time.GetUtcNow() };
        details.ApplyTo(hall);
        return await ApplyAsync(venueId, hall.Id, await store.CreateAsync(hall, limits.HallsPerVenue, cancellationToken), cancellationToken);
    }

    public async Task<Result<HallDetail>> UpdateDetailsAsync(
        Guid venueId, Guid hallId, string? name, string? level, bool isStepFree, string? notes, CancellationToken cancellationToken)
    {
        if (HallDetails.TryNormalize(name, level, isStepFree, notes) is not { } details)
            return Result<HallDetail>.Failure(AppErrors.InvalidRequest);

        return await store.UpdateDetailsAsync(venueId, hallId, details, cancellationToken)
            ? await GetAsync(venueId, hallId, cancellationToken)
            : Result<HallDetail>.Failure(AppErrors.NotFound);
    }

    public async Task<Result<HallDetail>> SaveLayoutAsync(
        Guid venueId, Guid hallId, int version, int columns, int rows, IReadOnlyList<HallLayoutItem> items, Guid actorId,
        CancellationToken cancellationToken)
    {
        if (HallLayoutRules.TryNormalize(columns, rows, items, limits.ItemsPerHall) is not { } normalized)
            return Result<HallDetail>.Failure(AppErrors.InvalidRequest);

        var change = await store.SaveLayoutAsync(venueId, hallId, version, columns, rows, normalized, actorId, time.GetUtcNow(), cancellationToken);
        return await ApplyAsync(venueId, hallId, change, cancellationToken);
    }

    // Events keep their own copy of the scheme, so deleting a hall does not change them.
    public async Task<Result> DeleteAsync(Guid venueId, Guid hallId, Guid actorId, CancellationToken cancellationToken) =>
        await store.DeleteAsync(venueId, hallId, actorId, time.GetUtcNow(), cancellationToken)
            ? Result.Success()
            : Result.Failure(AppErrors.NotFound);

    private async Task<Result<HallDetail>> ApplyAsync(Guid venueId, Guid hallId, HallChange change, CancellationToken cancellationToken) =>
        change switch
        {
            HallChange.Done => await GetAsync(venueId, hallId, cancellationToken),
            HallChange.LimitReached => Result<HallDetail>.Failure(AppErrors.HallLimitReached),
            HallChange.Changed => Result<HallDetail>.Failure(AppErrors.HallChanged),
            _ => Result<HallDetail>.Failure(AppErrors.NotFound)
        };
}
