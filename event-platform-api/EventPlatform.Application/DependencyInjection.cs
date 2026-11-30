using EventPlatform.Application.Features.Admin;
using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Venues;
using Microsoft.Extensions.DependencyInjection;

namespace EventPlatform.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<AdminService>();
        services.AddScoped<AccountService>();
        services.AddScoped<EventService>();
        services.AddScoped<VenueService>();
        return services;
    }
}
