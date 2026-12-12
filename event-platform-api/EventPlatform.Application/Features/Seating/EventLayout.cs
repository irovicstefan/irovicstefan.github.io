using EventPlatform.Application.Common;

namespace EventPlatform.Application.Features.Seating;

// An event's own copy of one hall scheme (plan 8.5 "Raspored događaja"). An event of a partner venue has
// one per hall the venue gives it (none, one or several, e.g. two floors), taken when the hall is added.
// Changing or deleting the hall later does not change it; removing the hall from the event deletes the
// copy with its tables.
public sealed class EventLayout : ISoftDeletable
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid EventId { get; init; }
    // The hall the scheme was copied from, and the version of its scheme at that moment, so the venue
    // sees when the hall was changed afterwards.
    public Guid HallId { get; init; }
    public int HallVersion { get; set; }
    public int Columns { get; set; }
    public int Rows { get; set; }
    // Raised by every save of the venue's scheme and by every new copy, so a save based on an older
    // layout is refused. The per-table choices (in use, name for the event) do not raise it: they
    // touch fields the scheme save keeps.
    public int Version { get; set; } = 1;
    public required DateTimeOffset CopiedAtUtc { get; set; }
    public DateTimeOffset? DeletedAtUtc { get; set; }
    public Guid? DeletedByUserId { get; set; }
}
