namespace EventPlatform.Application.Features.Auth;

// What the sign-in record notes (plan 16.8): every sign-in and every failure, without codes or tokens.
public enum AuthEventKind
{
    CodeRequested = 1,
    SignedIn = 2,
    CodeRejected = 3,
    // Too many wrong codes for the address; it is locked for a while.
    AddressLocked = 4,
    // A request refused by a rate limit or the bot check.
    RequestRefused = 5,
    SignedOut = 6,
    SessionsRevoked = 7,
    // A sign-in link that was used, replaced, expired or malformed.
    LinkRejected = 8,
    // The email with the code could not be sent.
    CodeNotSent = 9,
    // The address was proven, but its account is disabled.
    AccountDisabled = 10
}
