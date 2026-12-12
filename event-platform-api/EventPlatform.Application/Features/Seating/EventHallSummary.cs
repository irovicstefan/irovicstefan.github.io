namespace EventPlatform.Application.Features.Seating;

// A hall of an event in the venue's and the admin's event views (`LayoutId` opens its layout): all its
// tables, those in use (not left out by the organizer) and the seats of the tables in use.
// `IsHallDeleted`: the venue deleted the hall; the event keeps its copy. `HasGuests`: guests are seated at
// its tables, so it is not removed from the event.
public sealed record EventHallSummary(
    Guid LayoutId, Guid HallId, string HallName, int TableCount, int UsedTableCount, int SeatCapacity, bool IsHallDeleted,
    bool HasGuests);
