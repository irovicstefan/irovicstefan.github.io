namespace EventPlatform.Application.Features.Auth;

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
    SessionsRevoked = 7
}
