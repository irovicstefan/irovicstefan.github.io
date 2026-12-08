namespace EventPlatform.Application.Features.Teams;

// A newly issued invitation, the only response that carries its token. `EmailSent` is false when the
// email could not be sent; the invitation is valid anyway and its link can be shared by hand.
public sealed record TeamInvitationLink<TRole>(
    Guid Id, string Email, string Token, TRole Role, DateTimeOffset ExpiresAtUtc, bool EmailSent)
    where TRole : struct, Enum;
