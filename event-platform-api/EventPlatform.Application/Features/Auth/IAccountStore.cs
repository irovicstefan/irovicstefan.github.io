namespace EventPlatform.Application.Features.Auth;

public interface IAccountStore
{
    Task<AppUser?> FindAsync(Guid userId, CancellationToken cancellationToken);
    // The account of a normalized address (EmailAddresses.TryNormalize), active or not.
    Task<AppUser?> FindByEmailAsync(string email, CancellationToken cancellationToken);
    // The account of a verified address, created on its first sign-in. `grantAdmin` gives it the Admin
    // role only while the platform has no active admin (the bootstrap admin).
    // Null when the account does not exist.
    Task<AppUser?> SetDisplayNameAsync(Guid userId, string displayName, CancellationToken cancellationToken);
    Task<AppUser> SignInAsync(string email, bool grantAdmin, DateTimeOffset now, CancellationToken cancellationToken);
}
