namespace EventPlatform.Application.Features.Auth;

// An account (plan 16.8). The email is its identity: unique, stored normalized (EmailAddresses).
// The name is missing until the person enters it after the first sign-in; screens show the email
// until then.
public sealed class AppUser
{
    public const int MaxDisplayNameLength = 120;

    public Guid Id { get; init; } = Guid.NewGuid();
    public required string Email { get; init; }
    public string? DisplayName { get; set; }
    public bool IsActive { get; set; } = true;
    public PlatformRole? PlatformRole { get; set; }
    public required DateTimeOffset CreatedAtUtc { get; init; }
    public DateTimeOffset? LastSignInAtUtc { get; set; }
}
