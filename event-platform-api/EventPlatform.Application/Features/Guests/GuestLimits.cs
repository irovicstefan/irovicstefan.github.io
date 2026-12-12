namespace EventPlatform.Application.Features.Guests;

// Guest list size (plan 19.1), like the team and hall limits. Bound from the "GuestLimits" configuration
// section; the defaults apply when it is missing.
public sealed class GuestLimits
{
    public const string SectionName = "GuestLimits";

    public int GuestsPerEvent { get; init; } = 1000;
}
