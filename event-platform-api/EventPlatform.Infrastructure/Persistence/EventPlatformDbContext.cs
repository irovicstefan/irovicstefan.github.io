using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Halls;
using EventPlatform.Application.Features.Invitations;
using EventPlatform.Application.Features.Venues;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

public sealed class EventPlatformDbContext(DbContextOptions<EventPlatformDbContext> options) : DbContext(options)
{
    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<Event> Events => Set<Event>();
    public DbSet<EventMembership> EventMemberships => Set<EventMembership>();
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
