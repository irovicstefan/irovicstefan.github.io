namespace EventPlatform.Application.Features.Auth;

public interface IAccountStore
{
    Task<AppUser?> FindAsync(Guid userId, CancellationToken cancellationToken);
    Task<AppUser> ProvisionAsync(ExternalIdentity identity, CancellationToken cancellationToken);
}
