namespace EventPlatform.Application.Features.Admin;

// A new venue and what happened to its owner (plan 16.9): the account with `OwnerEmail` became the
// owner at once and was notified (`OwnerAdded`), or an owner invitation was sent to that address.
// `EmailSent` tells whether that email went out; the venue exists either way.
public sealed record CreatedVenue(Guid Id, string Name, string City, string OwnerEmail, bool OwnerAdded, bool EmailSent);
