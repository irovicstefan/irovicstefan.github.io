using EventPlatform.Application.Features.Halls;

namespace EventPlatform.Application.Features.Seating;

// A table or landmark of an event's layout as both portals read it. The venue saves the scheme in the
// shape of the hall editor (HallLayoutItem, with this id); `Name` and `IsUnused` are changed per table.
// `Guests` are seated at the table and take `Seats` of it (a baby on a lap takes none): the venue sets the
// chairs by them, and a table with guests stays, in use, with at least `Seats` seats (plan 8.5). Counts,
// never names, so the venue may see them before the event is activated (plan 8.2).
public sealed record EventLayoutEntry(
    Guid Id,
    HallItemType Type,
    string? Label,
    string? Name,
    int X,
    int Y,
    int Width,
    int Height,
    int? MaxSeats,
    bool IsSpecial,
    bool IsUnused,
    int Guests,
    int Seats);
