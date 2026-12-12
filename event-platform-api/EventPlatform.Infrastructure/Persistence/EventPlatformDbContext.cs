using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Guests;
using EventPlatform.Application.Features.Halls;
using EventPlatform.Application.Features.Invitations;
using EventPlatform.Application.Features.Seating;
using EventPlatform.Application.Features.Venues;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

public sealed class EventPlatformDbContext(DbContextOptions<EventPlatformDbContext> options) : DbContext(options)
{
    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<UserSession> UserSessions => Set<UserSession>();
    public DbSet<LoginChallenge> LoginChallenges => Set<LoginChallenge>();
    public DbSet<AuthEvent> AuthEvents => Set<AuthEvent>();
    public DbSet<Event> Events => Set<Event>();
    public DbSet<EventMembership> EventMemberships => Set<EventMembership>();
    public DbSet<EventLayout> EventLayouts => Set<EventLayout>();
    public DbSet<EventLayoutItem> EventLayoutItems => Set<EventLayoutItem>();
    public DbSet<Guest> Guests => Set<Guest>();
    public DbSet<Hall> Halls => Set<Hall>();
    public DbSet<HallItem> HallItems => Set<HallItem>();
    public DbSet<Invitation> Invitations => Set<Invitation>();
    public DbSet<VenueOrganization> Venues => Set<VenueOrganization>();
    public DbSet<VenueMembership> VenueMemberships => Set<VenueMembership>();

    // Rows are deleted logically (ISoftDeletable), never physically: every foreign key restricts
    // deletes, so a referenced row cannot disappear by accident.
    protected override void OnModelCreating(ModelBuilder builder) =>
        builder.ApplyConfigurationsFromAssembly(typeof(EventPlatformDbContext).Assembly);
}
