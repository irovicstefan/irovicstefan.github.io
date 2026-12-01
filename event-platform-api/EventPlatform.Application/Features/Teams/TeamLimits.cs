namespace EventPlatform.Application.Features.Teams;

// Team sizes and invitation volume (plan 19.1), so the number of accounts grows only with real teams.
// Bound from the "TeamLimits" configuration section; the defaults apply when it is missing. They
// apply to the platform admin too.
public sealed class TeamLimits
{
    public const string SectionName = "TeamLimits";

    // Seats of an event: active members plus pending invitations.
    public int EventMembers { get; init; } = 10;
    // Seats of a venue: active members plus pending invitations.
    public int VenueMembers { get; init; } = 10;
    // Invitations one account may create in 24 hours, for any event or venue.
    public int InvitationsPerAccountPerDay { get; init; } = 20;
}
