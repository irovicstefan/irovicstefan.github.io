using EventPlatform.Application.Features.Teams;

namespace EventPlatform.Application.Features.Venues;

// The team of one venue and its invitations (see ITeamStore). A deactivated venue keeps its team but
// takes no new members (Unavailable).
public interface IVenueTeamStore : ITeamStore<VenueRole>
{
    // Adds an existing account at once (platform admin); a pending invitation to its address is replaced,
    // so its seat passes to the member. AccountUnavailable for a deactivated account, AlreadyMember for
    // an active member; Unavailable and LimitReached as for invitations.
    Task<TeamChange> AddMemberAsync(Guid venueId, Guid userId, VenueRole role, int memberLimit, DateTimeOffset now, CancellationToken cancellationToken);
    // The notice for an active member added by `actorId`; null when there is no such membership.
    Task<VenueMemberNotice?> FindNoticeAsync(Guid venueId, Guid userId, Guid actorId, CancellationToken cancellationToken);
}
