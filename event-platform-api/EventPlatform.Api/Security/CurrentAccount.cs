using EventPlatform.Application.Features.Auth;

namespace EventPlatform.Api.Security;

public sealed class CurrentAccount
{
    internal AppUser? User { get; set; }
    public Guid Id => ActiveUser.Id;
    public string DisplayName => ActiveUser.DisplayName;
    public string Email => ActiveUser.Email;

    private AppUser ActiveUser => User is { IsActive: true } user
        ? user
        : throw new InvalidOperationException("No active account in this request.");
}
