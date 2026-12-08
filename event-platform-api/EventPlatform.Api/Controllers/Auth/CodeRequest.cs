using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Auth;

namespace EventPlatform.Api.Controllers.Auth;

// Step one of the sign-in: the address, where to return afterwards, and the Turnstile token.
public sealed record CodeRequest(
    [Required, StringLength(EmailAddresses.MaxLength)] string Email,
    [StringLength(LoginChallenge.MaxReturnUrlLength)] string? ReturnUrl,
    [StringLength(2048)] string? BotToken);
