namespace EventPlatform.Application.Features.Halls;

// Hall counts and scheme sizes (plan 19.1). Bound from the "HallLimits" configuration section; the
// defaults apply when it is missing.
public sealed class HallLimits
{
    public const string SectionName = "HallLimits";

    public int HallsPerVenue { get; init; } = 10;
    // Tables and landmarks of one scheme.
    public int ItemsPerHall { get; init; } = 150;
}
