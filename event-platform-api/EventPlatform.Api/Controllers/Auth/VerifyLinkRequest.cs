using System.ComponentModel.DataAnnotations;

namespace EventPlatform.Api.Controllers.Auth;

// The token of the link in the sign-in email, posted by the web app's /login/verify page.
public sealed record VerifyLinkRequest([Required, StringLength(64)] string Token);
