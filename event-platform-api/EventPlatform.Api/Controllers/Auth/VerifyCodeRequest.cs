using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Auth;

namespace EventPlatform.Api.Controllers.Auth;

public sealed record VerifyCodeRequest(
    [Required, StringLength(EmailAddresses.MaxLength)] string Email,
    [Required, StringLength(16)] string Code);
