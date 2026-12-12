namespace EventPlatform.Application.Features.Seating;

public enum EventLayoutChange
{
    Done,
    // The event, its layout, the hall or the table is not found.
    NotFound,
    // The layout was saved or copied again by someone else meanwhile (the version is older), or the hall
    // was added to the event meanwhile.
    Changed
}
