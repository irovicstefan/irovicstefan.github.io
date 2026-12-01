namespace EventPlatform.Application.Features.Teams;

// A pending invitation. Its token is shown only once, when it is issued (TeamInvitationLink).
public sealed record TeamInvitation<TRole>(
    Guid Id, TRole Role, DateTimeOffset CreatedAtUtc, DateTimeOffset ExpiresAtUtc, string CreatedByName) where TRole : struct, Enum;
