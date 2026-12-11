namespace EventPlatform.Application.Features.Seating;

// The hall of an event in the venue's and the admin's event list; tables and seats count only the
// tables in use.
public sealed record EventLayoutSummary(Guid HallId, string HallName, int TableCount, int SeatCapacity);
