namespace EventPlatform.Application.Features.Seating;

// The event's own copy of a hall scheme (plan 8.5 "Raspored događaja"): one per event of a partner
// venue, taken when the venue chooses the hall. Changing or deleting the hall later does not change it.
public sealed class EventLayout
{
    public Guid EventId { get; init; }
    // The hall the scheme was copied from, and the version of its scheme at that moment, so the venue
    // sees when the hall was changed afterwards.
    public Guid HallId { get; set; }
    public int HallVersion { get; set; }
    public int Columns { get; set; }
    public int Rows { get; set; }
    // Raised by every save of the venue's scheme and by every new copy, so a save based on an older
    // layout is refused. The per-table choices (in use, name for the event) do not raise it: they
    // touch fields the scheme save keeps.
    public int Version { get; set; } = 1;
    public required DateTimeOffset CopiedAtUtc { get; set; }
}
