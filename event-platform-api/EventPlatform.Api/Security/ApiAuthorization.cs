using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Venues;
using Microsoft.AspNetCore.Authorization;

namespace EventPlatform.Api.Security;

internal static class ApiAuthorization
{
    internal const string Admin = "PlatformAdmin";
    internal const string ReadEvent = "ReadEvent";
    internal const string ReadVenue = "ReadVenue";

    internal static void AddEventPlatformAuthorization(this IServiceCollection services)
    {
        services.AddScoped<IAuthorizationHandler, ActiveAccountHandler>();
        var activeAccount = new AuthorizationPolicyBuilder().RequireAuthenticatedUser()
            .AddRequirements(new ActiveAccountRequirement()).Build();

        services.AddAuthorizationBuilder()
            .SetDefaultPolicy(activeAccount)
            .AddPolicy(Admin, policy => policy.RequireAuthenticatedUser()
                .AddRequirements(new ActiveAccountRequirement(PlatformRole.Admin)))
            .AddPolicy(ReadEvent, policy => policy.Combine(activeAccount).RequireAssertion(context =>
                context.Resource is EventSummary item && EventPermissions.ReadRoles.Contains(item.Role)))
            .AddPolicy(ReadVenue, policy => policy.Combine(activeAccount).RequireAssertion(context =>
                context.Resource is VenueSummary venue && VenuePermissions.ReadRoles.Contains(venue.Role)));
    }
}
