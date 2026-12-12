namespace EventPlatform.Application.Features.Guests;

// An event's whole guest list, ordered by name, with its counts and the most guests it may have.
public sealed record GuestList(Guid EventId, IReadOnlyList<GuestEntry> Guests, GuestCounts Counts, int GuestLimit);
