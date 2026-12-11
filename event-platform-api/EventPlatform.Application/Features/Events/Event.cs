using EventPlatform.Application.Common;

namespace EventPlatform.Application.Features.Events;

public sealed class Event : ISoftDeletable
{
    public const int MaxNameLength = 200;

    // The earliest date that is not yet in the past, with one day of tolerance: "today" in the
    // organizer's time zone can still be yesterday in UTC.
    public static DateOnly FirstCurrentDate(DateTimeOffset now) => DateOnly.FromDateTime(now.UtcDateTime).AddDays(-1);

    // Rules for name and date wherever they are set (venue, admin, organizer). A new or changed date may
    // not be in the past; the saved date may stay, so the name can be corrected after the day.
    public static bool TryNormalize(ref string name, DateOnly date, DateOnly? savedDate, DateTimeOffset now)
    {
        name = name.Trim();
        return name.Length is > 0 and <= MaxNameLength && (date == savedDate || date >= FirstCurrentDate(now));
    }

    public Guid Id { get; init; } = Guid.NewGuid();
    public required string Name { get; set; }
    public DateOnly Date { get; set; }
    public EventLifecycle Lifecycle { get; set; } = EventLifecycle.Draft;
    // The partner venue the draft was created for (plan 6.2, 7.1). The event keeps its own
    // membership: the venue's team gets no event role from this link.
    public Guid? VenueOrganizationId { get; init; }
    public Guid? CreatedByUserId { get; init; }
    public required DateTimeOffset CreatedAtUtc { get; init; }
    public DateTimeOffset? DeletedAtUtc { get; init; }
    public Guid? DeletedByUserId { get; init; }
}
