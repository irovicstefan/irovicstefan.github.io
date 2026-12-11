using EventPlatform.Application.Features.Seating;

namespace EventPlatform.Application.Features.Events;

// An event of a partner venue as the venue's team and the platform admin see it: the basics,
// its hall, its organizers and the pending owner invitation (plan 8.2: no guests or seating before activation).
public sealed record VenueEvent(
    Guid Id,
    string Name,
    DateOnly Date,
    EventLifecycle Lifecycle,
    Guid VenueId,
    string VenueName,
    // Always true in the venue portal (a deactivated venue is closed); the admin sees inactive ones.
    bool VenueIsActive,
    DateTimeOffset CreatedAtUtc,
    // Missing until the venue chooses the hall.
    EventLayoutSummary? Layout,
    IReadOnlyList<EventOrganizer> Organizers,
    PendingInvitation? OwnerInvitation);
