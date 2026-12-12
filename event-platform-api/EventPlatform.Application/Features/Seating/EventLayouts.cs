namespace EventPlatform.Application.Features.Seating;

// Every hall of an event, by hall name; empty while the venue has given it none. Each change answers
// with the whole set, so a client replaces its state at once. `ItemLimit` is how many tables and
// landmarks one hall's layout may hold.
public sealed record EventLayouts(Guid EventId, IReadOnlyList<EventLayoutDetail> Layouts, int ItemLimit);
