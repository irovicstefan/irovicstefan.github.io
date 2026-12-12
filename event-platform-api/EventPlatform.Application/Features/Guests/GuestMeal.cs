namespace EventPlatform.Application.Features.Guests;

// The menu of a guest (plan 8.6). NotChosen is never counted as standard. Stored by name, so venue-defined
// options can be added later without a migration.
public enum GuestMeal
{
    NotChosen = 1,
    Standard = 2,
    Vegetarian = 3,
    Vegan = 4,
    Children = 5,
    // Described by the meal note.
    Other = 6
}
