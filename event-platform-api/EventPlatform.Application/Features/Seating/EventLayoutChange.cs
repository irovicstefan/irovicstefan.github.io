namespace EventPlatform.Application.Features.Seating;

public enum EventLayoutChange
{
    Done,
    // The event, its layout, the hall or the table is not found.
    NotFound,
    // The layout was saved or copied again by someone else meanwhile (the version is older), or the hall
    // was added to the event meanwhile.
    Changed,
    // Guests are seated at tables of the layout, so it is not copied again or removed.
    LayoutHasGuests,
    // Guests are seated at the table, so it stays, in use, with at least as many seats.
    TableHasGuests
}
