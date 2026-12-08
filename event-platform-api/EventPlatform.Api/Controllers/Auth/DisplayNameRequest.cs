using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Auth;

namespace EventPlatform.Api.Controllers.Auth;

public sealed record DisplayNameRequest([Required, StringLength(AppUser.MaxDisplayNameLength)] string DisplayName);
