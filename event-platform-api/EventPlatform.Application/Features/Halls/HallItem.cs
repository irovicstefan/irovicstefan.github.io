using EventPlatform.Application.Common;

namespace EventPlatform.Application.Features.Halls;

// A table or landmark on the hall grid. The id stays stable across saves, so an event copy can name
// its origin (phase 3). Position and size are grid cells, starting at column 0, row 0.
public sealed class HallItem : ISoftDeletable
{
    public const int MaxLabelLength = 40;
    public const int MaxSeatsPerTable = 40;
    // A table covers at most this many cells per side; landmarks may span the whole grid.
    public const int MaxTableSize = 8;

    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid HallId { get; init; }
    public HallItemType Type { get; set; }
    public string? Label { get; set; }
    public int X { get; set; }
    public int Y { get; set; }
    public int Width { get; set; } = 1;
    public int Height { get; set; } = 1;
    // Tables only: the most people the venue can seat at it.
    public int? MaxSeats { get; set; }
    // Tables only: e.g. the couple's or the children's table.
    public bool IsSpecial { get; set; }
    public DateTimeOffset? DeletedAtUtc { get; set; }
    public Guid? DeletedByUserId { get; set; }
}
