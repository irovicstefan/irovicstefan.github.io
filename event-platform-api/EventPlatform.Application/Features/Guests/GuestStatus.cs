namespace EventPlatform.Application.Features.Guests;

// Whether the guest comes, recorded by the organizer until RSVP exists (plan 8.4). A guest who is not
// coming stays on the list but takes no seat and no meal. Stored by name.
public enum GuestStatus
{
    Expected = 1,
    Unknown = 2,
    NotComing = 3
}
