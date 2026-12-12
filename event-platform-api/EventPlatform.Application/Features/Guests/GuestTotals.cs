namespace EventPlatform.Application.Features.Guests;

// What the venue and the admin see of a guest list before activation (plan 8.2): how many people, never
// the names, and on purpose not the meals, which activation unlocks (8.11).
public sealed record GuestTotals(int Invited, int Expected, int Unknown, int NotComing, int Crew, int Seats)
{
    public static GuestTotals Of(GuestCounts counts) =>
        new(counts.Invited, counts.Expected, counts.Unknown, counts.NotComing, counts.Crew, counts.Seats);
}
