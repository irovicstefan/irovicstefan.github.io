namespace EventPlatform.Application.Features.Guests;

// A guest as the event's team sees it, private note included.
public sealed record GuestEntry(
    Guid Id,
    string Name,
    GuestCategory Category,
    GuestStatus Status,
    bool NeedsSeat,
    bool NeedsMeal,
    GuestMeal Meal,
    string? MealNote,
    string? VenueNote,
    string? PrivateNote,
    Guid? TableId);
