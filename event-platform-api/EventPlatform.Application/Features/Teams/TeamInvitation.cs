namespace EventPlatform.Application.Features.Teams;

// A pending invitation and the address it was sent to. Its token is shown only once, when it is
// issued (TeamInvitationLink); sending it again issues a new one.
public sealed record TeamInvitation<TRole>(
    Guid Id, string Email, TRole Role, DateTimeOffset CreatedAtUtc, DateTimeOffset ExpiresAtUtc, string CreatedByName)
    where TRole : struct, Enum;
