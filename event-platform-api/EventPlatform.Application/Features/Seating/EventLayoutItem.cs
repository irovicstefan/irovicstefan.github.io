using EventPlatform.Application.Common;
using EventPlatform.Application.Features.Halls;

namespace EventPlatform.Application.Features.Seating;

// A table or landmark of one hall of an event (EventLayout): a copy of a hall item (or one the venue added
// for this event), with the choices made for the event. The id stays stable across saves, so guests can be
// seated at it (P1-11). Position, size and seats follow the rules of the hall scheme (HallLayoutRules).
public sealed class EventLayoutItem : ISoftDeletable
{
    public const int MaxNameLength = 60;

    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid EventLayoutId { get; init; }
    // The hall item it was copied from; missing for an item the venue added to this event only.
    public Guid? SourceItemId { get; set; }
    public HallItemType Type { get; set; }
    // The venue's label (table number), as in the hall.
    public string? Label { get; set; }
    // Tables only: the organizer's name for this event (e.g. "Photographers and band"); the hall keeps its label.
    public string? Name { get; set; }
    public int X { get; set; }
    public int Y { get; set; }
    public int Width { get; set; } = 1;
    public int Height { get; set; } = 1;
    public int? MaxSeats { get; set; }
    public bool IsSpecial { get; set; }
    // Tables only: "we do not use it"; it stays on the map but has no seats for this event.
    public bool IsUnused { get; set; }
    public DateTimeOffset? DeletedAtUtc { get; set; }
    public Guid? DeletedByUserId { get; set; }

    // A blank name is stored as missing.
    public static bool TryNormalizeName(ref string? name)
    {
        name = string.IsNullOrWhiteSpace(name) ? null : name.Trim();
        return (name?.Length ?? 0) <= MaxNameLength;
    }
}
