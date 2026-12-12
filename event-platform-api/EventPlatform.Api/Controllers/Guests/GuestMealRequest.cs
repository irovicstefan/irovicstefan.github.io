using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Guests;

namespace EventPlatform.Api.Controllers.Guests;

// One meal for one or several guests (a bulk action on the list); without a meal `Meal` is ignored.
public sealed record GuestMealRequest(
    [Required] [MinLength(1)] IReadOnlyList<Guid>? GuestIds,
    [Required] bool? NeedsMeal,
    [Required] GuestMeal? Meal);
