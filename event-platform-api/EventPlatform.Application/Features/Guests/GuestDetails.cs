namespace EventPlatform.Application.Features.Guests;

// The data of a guest as the organizer enters it. TryNormalize trims text, stores blank text as missing and
// keeps the meal consistent: without a meal it is NotChosen, and only Other keeps a note.
public sealed record GuestDetails(
    string? Name,
    GuestCategory Category,
    GuestStatus Status,
    bool NeedsSeat,
    bool NeedsMeal,
    GuestMeal Meal,
    string? MealNote,
    string? VenueNote,
    string? PrivateNote)
{
    public GuestDetails? TryNormalize()
    {
        var meal = NeedsMeal ? Meal : GuestMeal.NotChosen;
        var details = this with
        {
            Name = Name?.Trim() ?? "",
            Meal = meal,
            MealNote = meal == GuestMeal.Other ? Clean(MealNote) : null,
            VenueNote = Clean(VenueNote),
            PrivateNote = Clean(PrivateNote)
        };
        return details.Name!.Length is > 0 and <= Guest.MaxNameLength &&
            Enum.IsDefined(Category) && Enum.IsDefined(Status) && Enum.IsDefined(Meal) &&
            (details.MealNote?.Length ?? 0) <= Guest.MaxMealNoteLength &&
            (details.VenueNote?.Length ?? 0) <= Guest.MaxNoteLength &&
            (details.PrivateNote?.Length ?? 0) <= Guest.MaxNoteLength
            ? details
            : null;
    }

    // Normalized details only.
    public void ApplyTo(Guest guest)
    {
        guest.Name = Name!;
        guest.Category = Category;
        guest.Status = Status;
        guest.NeedsSeat = NeedsSeat;
        guest.NeedsMeal = NeedsMeal;
        guest.Meal = Meal;
        guest.MealNote = MealNote;
        guest.VenueNote = VenueNote;
        guest.PrivateNote = PrivateNote;
        // The table stays as it is (SetTable changes it), except for a guest who is no longer coming.
        if (Status == GuestStatus.NotComing)
            guest.TableId = null;
    }

    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
