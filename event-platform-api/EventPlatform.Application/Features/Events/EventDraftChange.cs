namespace EventPlatform.Application.Features.Events;

// Outcome of an atomic change to a venue's event draft; VenueEventService maps it to an application error.
public enum EventDraftChange
{
    Done,
    NotFound,
    HasOwner,
    VenueUnavailable,
    // The hall chosen for a new event is not a hall of its venue.
    HallNotFound
}
