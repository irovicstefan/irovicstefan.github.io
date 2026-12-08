using EventPlatform.Application.Features.Auth;

namespace EventPlatform.Api.Security;

public sealed class CurrentAccount
{
    internal AppUser? User { get; set; }
    // The session of this request (sign-out, signing out other devices).
    internal Guid? SessionId { get; set; }
    // Also set on public endpoints when the request carries a valid session.
    public bool IsSignedIn => User is { IsActive: true };
    public Guid Id => ActiveUser.Id;
    // Missing until the person enters a name after the first sign-in.
    public string? DisplayName => ActiveUser.DisplayName;
    public string Email => ActiveUser.Email;

    private AppUser ActiveUser => User is { IsActive: true } user
        ? user
        : throw new InvalidOperationException("No active account in this request.");
}
