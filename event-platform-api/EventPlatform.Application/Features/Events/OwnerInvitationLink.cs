namespace EventPlatform.Application.Features.Events;

// A newly issued handover invitation, the only response that carries its token. `EmailSent` is false
// when the email could not be sent; the invitation is valid anyway and its link can be shared by hand.
public sealed record OwnerInvitationLink(string Email, string Token, DateTimeOffset ExpiresAtUtc, bool EmailSent);
