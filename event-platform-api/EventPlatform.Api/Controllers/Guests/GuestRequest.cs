using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Guests;

namespace EventPlatform.Api.Controllers.Guests;

// A guest as the organizer enters it (plan 8.4). Every value is sent, also on a change; the meal note is
// kept only with the "other" meal, and a guest without a meal gets "not chosen".
public sealed record GuestRequest(
    [Required] [StringLength(Guest.MaxNameLength)] string? Name,
    [Required] GuestCategory? Category,
    [Required] GuestStatus? Status,
    [Required] bool? NeedsSeat,
    [Required] bool? NeedsMeal,
    [Required] GuestMeal? Meal,
    [StringLength(Guest.MaxMealNoteLength)] string? MealNote,
    [StringLength(Guest.MaxNoteLength)] string? VenueNote,
    [StringLength(Guest.MaxNoteLength)] string? PrivateNote)
{
    public GuestDetails ToDetails() =>
        new(Name, Category!.Value, Status!.Value, NeedsSeat!.Value, NeedsMeal!.Value, Meal!.Value, MealNote, VenueNote, PrivateNote);
}
