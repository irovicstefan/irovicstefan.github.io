namespace EventPlatform.Api.Controllers.Auth;

// Where to go after signing in (null: the start page); NeedsName asks for the name first.
public sealed record SignedInResponse(string? ReturnUrl, bool NeedsName);
