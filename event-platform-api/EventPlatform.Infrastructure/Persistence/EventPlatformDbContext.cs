using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Venues;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

public sealed class EventPlatformDbContext(DbContextOptions<EventPlatformDbContext> options) : DbContext(options)
{
    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<Event> Events => Set<Event>();
    public DbSet<EventMembership> EventMemberships => Set<EventMembership>();
    public DbSet<VenueOrganization> Venues => Set<VenueOrganization>();
    public DbSet<VenueMembership> VenueMemberships => Set<VenueMembership>();

    protected override void OnModelCreating(ModelBuilder builder) =>
        builder.ApplyConfigurationsFromAssembly(typeof(EventPlatformDbContext).Assembly);
}
