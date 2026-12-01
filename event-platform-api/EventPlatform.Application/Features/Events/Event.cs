using EventPlatform.Application.Common;

namespace EventPlatform.Application.Features.Events;

public sealed class Event : ISoftDeletable
{
    public const int MaxNameLength = 200;

    // Rules for name and date wherever they are set (venue, admin, organizer). One day of tolerance:
    // "today" in the organizer's time zone can still be yesterday in UTC.
    public static bool TryNormalize(ref string name, DateOnly date, DateTimeOffset now)
    {
        name = name.Trim();
        return name.Length is > 0 and <= MaxNameLength && date >= DateOnly.FromDateTime(now.UtcDateTime).AddDays(-1);
    }

    public Guid Id { get; init; } = Guid.NewGuid();
    public required string Name { get; set; }
    public DateOnly Date { get; set; }
    public EventLifecycle Lifecycle { get; set; } = EventLifecycle.Draft;
    // The partner venue the draft was created for (plan 6.2, 7.1). The event keeps its own
    // membership: the venue's team gets no event role from this link.
    public Guid? VenueOrganizationId { get; init; }
    public Guid? CreatedByUserId { get; init; }
    public DateTimeOffset CreatedAtUtc { get; init; }
    public DateTimeOffset? DeletedAtUtc { get; init; }
    public Guid? DeletedByUserId { get; init; }
}
