namespace EventPlatform.Application.Features.Auth;

// The bot check of the code request (Cloudflare Turnstile, plan 16.8). Always passes when it is not
// configured (development). `action` names the form the token was made for, so a token from another
// form or site does not pass.
public interface IBotCheck
{
    Task<bool> PassesAsync(string? token, string action, string? ipAddress, CancellationToken cancellationToken);
}
