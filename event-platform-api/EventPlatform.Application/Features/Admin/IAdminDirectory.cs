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
    // Deactivating revokes the pending invitations the venue side issued (owner invitations of its
    // events), because its closed portal can no longer revoke them. Reactivating does not restore them.
    Task<AdminChange> SetVenueActiveAsync(Guid venueId, bool isActive, DateTimeOffset now, CancellationToken cancellationToken);
    // Soft-deletes a venue without events (HasEvents otherwise) and revokes its pending invitations.
    Task<AdminChange> DeleteVenueAsync(Guid venueId, Guid actorId, DateTimeOffset now, CancellationToken cancellationToken);

}
