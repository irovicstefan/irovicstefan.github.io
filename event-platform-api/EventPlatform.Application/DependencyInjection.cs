using EventPlatform.Application.Features.Admin;
using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Guests;
using EventPlatform.Application.Features.Halls;
using EventPlatform.Application.Features.Invitations;
using EventPlatform.Application.Features.Seating;
using EventPlatform.Application.Features.Venues;
using Microsoft.Extensions.DependencyInjection;

namespace EventPlatform.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<AdminService>();
        services.AddScoped<AccountService>();
        services.AddScoped<SignInService>();
        services.AddScoped<EventService>();
        services.AddScoped<EventLayoutService>();
        services.AddScoped<EventTeamService>();
        services.AddScoped<GuestService>();
        services.AddScoped<HallService>();
        services.AddScoped<InvitationService>();
        services.AddScoped<InvitationQuota>();
        services.AddScoped<InvitationSender>();
        services.AddScoped<VenueEventService>();
        services.AddScoped<VenueMemberNotifier>();
        services.AddScoped<VenueService>();
        services.AddScoped<VenueTeamService>();
        return services;
    }
}
