using EventPlatform.Application.Features.Admin;
using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Halls;
using EventPlatform.Application.Features.Invitations;
using EventPlatform.Application.Features.Venues;
using EventPlatform.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace EventPlatform.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDbContext<EventPlatformDbContext>(options =>
            options.UseNpgsql(configuration.GetConnectionString("Default")).UseSnakeCaseNamingConvention());
        services.AddSingleton(TimeProvider.System);
        services.AddScoped<IAdminDirectory, AdminDirectory>();
        services.AddScoped<IAccountStore, AccountStore>();
        services.AddScoped<IEventStore, EventStore>();
        services.AddScoped<IEventTeamStore, EventTeamStore>();
        services.AddScoped<IHallStore, HallStore>();
        services.AddScoped<IInvitationStore, InvitationStore>();
        services.AddScoped<IVenueEventStore, VenueEventStore>();
        services.AddScoped<IVenueProfileStore, VenueProfileStore>();
        services.AddScoped<IVenueReader, VenueReader>();
        services.AddScoped<IVenueTeamStore, VenueTeamStore>();
        return services;
    }
}
