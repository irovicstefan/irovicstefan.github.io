using EventPlatform.Application.Common;

namespace EventPlatform.Application.Features.Halls;

// A hall of a venue with its scheme on a grid (plan 8.5): one scheme per hall, drawn by the venue
// owners. Events get their own copy (phase 3), so changing the scheme never changes an event.
public sealed class Hall : ISoftDeletable
{
    public const int MaxNameLength = 120;
    public const int MaxLevelLength = 60;
    public const int MaxNotesLength = 500;
    public const int MinGridSize = 4;
    public const int MaxGridSize = 48;
    public const int DefaultColumns = 20;
    public const int DefaultRows = 14;

    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid VenueOrganizationId { get; init; }
    public required string Name { get; set; }
    // E.g. ground floor, first floor, terrace.
    public string? Level { get; set; }
    // Reachable without stairs.
    public bool IsStepFree { get; set; }
    public string? Notes { get; set; }
    public int Columns { get; set; } = DefaultColumns;
    public int Rows { get; set; } = DefaultRows;
    // Raised by every scheme save, so a save based on an older scheme is refused.
    public int LayoutVersion { get; set; } = 1;
    public required DateTimeOffset CreatedAtUtc { get; init; }
    public DateTimeOffset? DeletedAtUtc { get; init; }
    public Guid? DeletedByUserId { get; init; }
}
