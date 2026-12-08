namespace EventPlatform.Application.Features.Halls;

public enum HallChange
{
    Done,
    NotFound,
    // The venue already has as many halls as allowed.
    LimitReached,
    // The scheme was saved by someone else meanwhile (the version is older).
    Changed
}
