namespace EventPlatform.Application.Features.Guests;

public enum GuestChange
{
    Done,
    NotFound,
    LimitReached,
    // The table is marked "we do not use it", so nobody sits at it.
    TableUnused
}
