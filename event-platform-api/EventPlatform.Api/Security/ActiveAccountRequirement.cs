using EventPlatform.Application.Features.Auth;
using Microsoft.AspNetCore.Authorization;

namespace EventPlatform.Api.Security;

internal sealed record ActiveAccountRequirement(PlatformRole? RequiredRole = null) : IAuthorizationRequirement;
