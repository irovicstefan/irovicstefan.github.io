namespace EventPlatform.Application.Features.Events;

// Outcome of an atomic change to a venue's event draft; VenueEventService maps it to an application error.
public enum EventDraftChange
{
    Done,
    NotFound,
    HasOwner,
    VenueUnavailable
}
