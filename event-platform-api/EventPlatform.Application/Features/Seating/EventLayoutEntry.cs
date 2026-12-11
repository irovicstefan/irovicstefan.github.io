using EventPlatform.Application.Features.Halls;

namespace EventPlatform.Application.Features.Seating;

// A table or landmark of an event's layout as both portals read it. The venue saves the scheme in the
// shape of the hall editor (HallLayoutItem, with this id); `Name` and `IsUnused` are changed per table.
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
    bool IsUnused);
