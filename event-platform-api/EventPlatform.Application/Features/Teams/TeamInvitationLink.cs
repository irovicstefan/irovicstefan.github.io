namespace EventPlatform.Application.Features.Teams;

// A newly issued invitation, the only response that carries its token.
public sealed record TeamInvitationLink<TRole>(Guid Id, string Token, TRole Role, DateTimeOffset ExpiresAtUtc)
    where TRole : struct, Enum;
