using Microsoft.AspNetCore.Authorization;

namespace EventPlatform.Api.Security;

internal sealed class ActiveAccountHandler(CurrentAccount account) : AuthorizationHandler<ActiveAccountRequirement>
{
    protected override Task HandleRequirementAsync(AuthorizationHandlerContext context, ActiveAccountRequirement requirement)
    {
        if (account.User is { IsActive: true } user &&
            (requirement.RequiredRole is null || user.PlatformRole == requirement.RequiredRole))
            context.Succeed(requirement);

        return Task.CompletedTask;
    }
}
