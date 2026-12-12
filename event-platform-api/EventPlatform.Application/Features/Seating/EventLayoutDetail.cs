namespace EventPlatform.Application.Features.Seating;

// One hall of an event: its copy of the hall's scheme with the grid and items. `Version` goes back with
// the venue's next scheme save or a new copy.
public sealed record EventLayoutDetail(
    Guid Id,
    EventLayoutHall Hall,
    int Columns,
    int Rows,
    int Version,
    IReadOnlyList<EventLayoutEntry> Items);
