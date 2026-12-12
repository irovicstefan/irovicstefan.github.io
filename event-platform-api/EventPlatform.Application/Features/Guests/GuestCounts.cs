namespace EventPlatform.Application.Features.Guests;

// The counts of a guest list that are never mixed up (plan 8.5 "Važni brojači"). Guests are the invited
// people, so crew are counted apart from them; a guest who is not coming takes no seat and no meal.
// - Invited: every guest on the list, whatever the status; Expected, Unknown and NotComing split it.
// - Crew: crew who are coming (not NotComing).
// - Seats: places needed by everyone coming, crew included.
// - Meals: by menu, for the guests coming (NotChosen included, so the gap shows); crew meals are a line of
//   their own, as the kitchen serves them apart (8.6).
// - WithoutMeal: guests coming who need no meal (a baby), so the people and the meals both add up.
// - Unseated: of the Seats, those of guests at no table yet (plan 8.5 "neraspoređeni").
// The venue and the admin see only these counts (plan 8.2), never the names.
public sealed record GuestCounts(
    int Invited,
    int Expected,
    int Unknown,
    int NotComing,
    int Crew,
    int Seats,
    IReadOnlyList<GuestMealCount> Meals,
    int CrewMeals,
    int WithoutMeal,
    int Unseated)
{
    public static GuestCounts Of(IReadOnlyCollection<Guest> guests)
    {
        var invited = guests.Where(guest => guest.Category != GuestCategory.Crew).ToList();
        var coming = guests.Where(guest => guest.Status != GuestStatus.NotComing).ToList();
        var meals = coming.Where(guest => guest.NeedsMeal && guest.Category != GuestCategory.Crew)
            .GroupBy(guest => guest.Meal)
            .OrderBy(group => group.Key)
            .Select(group => new GuestMealCount(group.Key, group.Count(), group.Count(guest => guest.Status == GuestStatus.Unknown)))
            .ToList();

        return new GuestCounts(
            invited.Count,
            invited.Count(guest => guest.Status == GuestStatus.Expected),
            invited.Count(guest => guest.Status == GuestStatus.Unknown),
            invited.Count(guest => guest.Status == GuestStatus.NotComing),
            coming.Count(guest => guest.Category == GuestCategory.Crew),
            coming.Count(guest => guest.NeedsSeat),
            meals,
            coming.Count(guest => guest.NeedsMeal && guest.Category == GuestCategory.Crew),
            coming.Count(guest => !guest.NeedsMeal && guest.Category != GuestCategory.Crew),
            coming.Count(guest => guest.NeedsSeat && guest.TableId == null));
    }
}
