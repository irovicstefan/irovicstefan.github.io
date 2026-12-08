namespace EventPlatform.Application.Features.Halls;

// A hall with its scheme. `Version` goes back with the next scheme save; `ItemLimit` is how many
// tables and landmarks the scheme may hold.
public sealed record HallDetail(
    Guid Id,
    Guid VenueId,
    string Name,
    string? Level,
    bool IsStepFree,
    string? Notes,
    int Columns,
    int Rows,
    int Version,
    IReadOnlyList<HallLayoutItem> Items,
    int ItemLimit);
