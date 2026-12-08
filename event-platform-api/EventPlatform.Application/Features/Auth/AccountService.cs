using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Auth;

// Accounts behind the sign-in (plan 16.8): the account of an email address whose ownership was just
// proven, created on the first sign-in; the bootstrap admin of an empty system.
public sealed class AccountService(IAccountStore store, AuthSettings settings, TimeProvider time)
{
    public Task<AppUser?> FindAsync(Guid userId, CancellationToken cancellationToken) => store.FindAsync(userId, cancellationToken);

    // Callers have verified that the person owns the address.
    public async Task<Result<AppUser>> SignInAsync(string verifiedEmail, CancellationToken cancellationToken)
    {
        if (EmailAddresses.TryNormalize(verifiedEmail) is not { } email)
            return Result<AppUser>.Failure(AppErrors.InvalidRequest);

        var grantAdmin = EmailAddresses.TryNormalize(settings.BootstrapAdminEmail) == email;
        var user = await store.SignInAsync(email, grantAdmin, time.GetUtcNow(), cancellationToken);
        return user.IsActive ? Result<AppUser>.Success(user) : Result<AppUser>.Failure(AppErrors.AccountDisabled);
    }

    // The name others see in teams; entered after the first sign-in and changed in the profile.
    public async Task<Result<AppUser>> SetDisplayNameAsync(Guid userId, string? displayName, CancellationToken cancellationToken)
    {
        var name = displayName?.Trim();
        if (string.IsNullOrEmpty(name) || name.Length > AppUser.MaxDisplayNameLength)
            return Result<AppUser>.Failure(AppErrors.InvalidRequest);

        return await store.SetDisplayNameAsync(userId, name, cancellationToken) is { } user
            ? Result<AppUser>.Success(user)
            : Result<AppUser>.Failure(AppErrors.NotFound);
    }
}
