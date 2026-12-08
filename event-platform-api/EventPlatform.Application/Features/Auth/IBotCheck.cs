namespace EventPlatform.Application.Features.Auth;

// The bot check of the code request (Cloudflare Turnstile, plan 16.8). Always passes when it is not
// configured (development).
public interface IBotCheck
{
    Task<bool> PassesAsync(string? token, string? ipAddress, CancellationToken cancellationToken);
}
