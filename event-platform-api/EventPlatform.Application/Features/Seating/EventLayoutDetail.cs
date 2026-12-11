namespace EventPlatform.Application.Features.Seating;

// An event's layout with its hall, grid and items. `Version` goes back with the venue's next scheme
// save or a new copy; `ItemLimit` is how many tables and landmarks the layout may hold.
public sealed record EventLayoutDetail(
    Guid EventId,
    EventLayoutHall Hall,
    int Columns,
    int Rows,
    int Version,
    IReadOnlyList<EventLayoutEntry> Items,
    int ItemLimit);
