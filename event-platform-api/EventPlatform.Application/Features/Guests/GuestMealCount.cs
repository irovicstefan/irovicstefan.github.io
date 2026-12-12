namespace EventPlatform.Application.Features.Guests;

// The meals of one menu for the guests coming; `Unsure` of them have not said yet whether they come
// (status Unknown), so the kitchen sees how firm the number is.
public sealed record GuestMealCount(GuestMeal Meal, int Count, int Unsure);
