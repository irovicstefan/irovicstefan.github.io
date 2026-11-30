using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Venues;

namespace EventPlatform.Application.Features.Admin;

public interface IAdminDirectory
{
    Task<IReadOnlyList<AdminUserSummary>> SearchUsersAsync(string? query, bool activeOnly, CancellationToken cancellationToken);
    Task<AdminUserDetail?> FindUserAsync(Guid userId, CancellationToken cancellationToken);

    // Applies the change while the active admins are locked, so concurrent admin changes cannot
    // leave the platform without an active admin. ActorNotAdmin when the actor lost that role meanwhile.
    Task<AdminChange> UpdateUserAsync(Guid actorId, Guid userId, Action<AppUser> update, CancellationToken cancellationToken);

    Task<IReadOnlyList<AdminVenueSummary>> ListVenuesAsync(CancellationToken cancellationToken);
    Task<AdminVenueDetail?> FindVenueAsync(Guid venueId, CancellationToken cancellationToken);
    Task<bool> CreateVenueAsync(VenueOrganization venue, Guid ownerUserId, CancellationToken cancellationToken);
    Task<AdminChange> UpdateVenueAsync(Guid venueId, Action<VenueOrganization> update, CancellationToken cancellationToken);

    // Membership changes of one venue are serialized, and none removes the venue's last active owner.
    Task<AdminChange> SetVenueMemberAsync(Guid venueId, Guid userId, VenueRole role, CancellationToken cancellationToken);
    Task<AdminChange> RemoveVenueMemberAsync(Guid venueId, Guid userId, CancellationToken cancellationToken);
}
