using EventPlatform.Application.Common;

namespace EventPlatform.Application.Features.Guests;

// One person on an event's guest list (plan 8.4). There are no groups: a family is several guests, and an
// unnamed companion is a guest of its own with a descriptive name (e.g. "Companion (Marko)"), renamed once
// known, so every seat and meal is counted once. The name is one free field, not first and last name, so
// it also takes a role ("Photographer"); the same name may appear more than once. No contact data is kept.
public sealed class Guest : ISoftDeletable
{
    public const int MaxNameLength = 120;
    public const int MaxMealNoteLength = 120;
    public const int MaxNoteLength = 500;

    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid EventId { get; init; }
    public required string Name { get; set; }
    public GuestCategory Category { get; set; }
    public GuestStatus Status { get; set; }
    // A physical place at a table (a baby on a lap needs none).
    public bool NeedsSeat { get; set; }
    public bool NeedsMeal { get; set; }
    // NotChosen while the guest needs no meal.
    public GuestMeal Meal { get; set; }
    // Only with GuestMeal.Other: a short description for the kitchen, not a medical record (plan 8.6).
    public string? MealNote { get; set; }
    // The table of one of the event's halls (EventLayoutItem) the guest sits at (plan 8.5): a table, not a
    // chair. A guest who is not coming has none, so every seated guest takes a seat (a baby on a lap at the
    // parents' table excepted, NeedsSeat false) and no hidden assignment keeps a table from the venue.
    public Guid? TableId { get; set; }
    // For the venue (seating, service); shown to the venue once it sees the guest list.
    public string? VenueNote { get; set; }
    // For the event's team only; never shown to the venue.
    public string? PrivateNote { get; set; }
    public required DateTimeOffset CreatedAtUtc { get; init; }
    public DateTimeOffset? DeletedAtUtc { get; set; }
    public Guid? DeletedByUserId { get; set; }
}
