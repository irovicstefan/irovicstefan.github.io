namespace EventPlatform.Application.Features.Auth;

public sealed class AppUser
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public required string Issuer { get; init; }
    public required string Subject { get; init; }
    public required string Email { get; set; }
    public required string DisplayName { get; set; }
    public bool IsActive { get; set; } = true;
    public PlatformRole? PlatformRole { get; set; }
    public DateTimeOffset CreatedAtUtc { get; init; }
    public DateTimeOffset LastSignInAtUtc { get; set; }
}
