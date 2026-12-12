using EventPlatform.Application.Features.Admin;
using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Guests;
using EventPlatform.Application.Features.Halls;
using EventPlatform.Application.Features.Invitations;
using EventPlatform.Application.Features.Seating;
using EventPlatform.Application.Features.Venues;
using EventPlatform.Infrastructure.Auth;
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
        services.AddScoped<IEventLayoutStore, EventLayoutStore>();
        services.AddScoped<IEventTeamStore, EventTeamStore>();
        services.AddScoped<IGuestStore, GuestStore>();
        services.AddScoped<IHallStore, HallStore>();
        services.AddScoped<IInvitationStore, InvitationStore>();
        services.AddScoped<IVenueEventStore, VenueEventStore>();
        services.AddScoped<IVenueProfileStore, VenueProfileStore>();
        services.AddScoped<IVenueReader, VenueReader>();
        services.AddScoped<IVenueTeamStore, VenueTeamStore>();

        // Sign-in and invitation emails (plan 16.8, 16.9). EmailSettings and TurnstileSettings are
        // registered by the host, which binds and validates them.
        services.AddScoped<ILoginChallengeStore, LoginChallengeStore>();
        services.AddScoped<IUserSessionStore, UserSessionStore>();
        services.AddScoped<IAuthEventStore, AuthEventStore>();
        services.AddScoped<SmtpTransport>();
        services.AddScoped<ISignInMailer, SmtpSignInMailer>();
        services.AddScoped<IInvitationMailer, SmtpInvitationMailer>();
        services.AddScoped<IVenueMemberMailer, SmtpVenueMemberMailer>();
        services.AddHttpClient<IBotCheck, TurnstileBotCheck>(client => client.Timeout = TimeSpan.FromSeconds(10));
        services.AddHostedService<AuthRetentionService>();
        return services;
    }
}
