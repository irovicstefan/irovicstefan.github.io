using EventPlatform.Application.Results;

namespace EventPlatform.Application.Features.Auth;

public sealed class AccountService(IAccountStore store)
{
    public Task<AppUser?> FindAsync(Guid userId, CancellationToken cancellationToken) => store.FindAsync(userId, cancellationToken);

    public async Task<Result<AppUser>> SignInAsync(ExternalIdentity identity, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(identity.Issuer) || identity.Issuer.Length > 255 ||
            string.IsNullOrWhiteSpace(identity.Subject) || identity.Subject.Length > 255 ||
            string.IsNullOrWhiteSpace(identity.Email) || identity.Email.Length > 320)
            return Result<AppUser>.Failure(AppErrors.AuthFailed);

        if (!identity.EmailVerified)
            return Result<AppUser>.Failure(AppErrors.EmailUnverified);

        var displayName = identity.DisplayName?.Trim();
        if (string.IsNullOrEmpty(displayName) || displayName.Length > 320)
            displayName = identity.Email;

        var user = await store.ProvisionAsync(identity with { DisplayName = displayName }, cancellationToken);
        return user.IsActive ? Result<AppUser>.Success(user) : Result<AppUser>.Failure(AppErrors.AccountDisabled);
    }
}
