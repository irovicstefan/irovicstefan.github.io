namespace EventPlatform.Api.Security;

// The browser-facing origin of the app (configuration "PublicOrigin"): links in emails point there,
// and anonymous sign-in writes must come from it.
public sealed record PublicOrigin(Uri Uri)
{
    public string Origin => Uri.GetLeftPart(UriPartial.Authority);

    // Anonymous writes (sign-in) carry no antiforgery token, so a browser request from another site is
    // refused by its Origin header. Clients without the header (scripts, tests) are not browsers.
    public bool Allows(HttpRequest request) =>
        request.Headers.Origin.Count == 0 ||
        (request.Headers.Origin.Count == 1 && string.Equals(request.Headers.Origin[0], Origin, StringComparison.OrdinalIgnoreCase));
}
