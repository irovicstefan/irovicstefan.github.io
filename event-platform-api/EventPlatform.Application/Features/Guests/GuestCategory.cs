namespace EventPlatform.Application.Features.Guests;

// Who the guest is (plan 8.4), apart from the meal and the seat they need. The web app suggests "needs a
// seat" and "needs a meal" from it (a baby: neither), and the organizer may change both. Crew (photographer,
// band, DJ) take a seat and a meal but are not invited guests (11.12.2026). Stored by name.
public enum GuestCategory
{
    Adult = 1,
    Child = 2,
    Baby = 3,
    Crew = 4
}
