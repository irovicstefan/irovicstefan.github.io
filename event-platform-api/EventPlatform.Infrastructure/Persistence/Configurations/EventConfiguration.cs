using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Venues;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EventPlatform.Infrastructure.Persistence.Configurations;

internal sealed class EventConfiguration : IEntityTypeConfiguration<Event>
{
    public void Configure(EntityTypeBuilder<Event> builder)
    {
        builder.Property(item => item.Name).HasMaxLength(Event.MaxNameLength);
        // The database default fills existing rows. 0 is not a lifecycle (the sentinel), so new events
        // always send their value.
        builder.Property(item => item.Lifecycle).HasConversion<string>().HasMaxLength(32)
            .HasDefaultValue(EventLifecycle.Draft).HasSentinel((EventLifecycle)0);
        builder.Property(item => item.CreatedAtUtc).HasDefaultValueSql("CURRENT_TIMESTAMP");
        builder.HasOne<VenueOrganization>().WithMany().HasForeignKey(item => item.VenueOrganizationId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<AppUser>().WithMany().HasForeignKey(item => item.CreatedByUserId).OnDelete(DeleteBehavior.Restrict);
        builder.IsSoftDeletable();
    }
}
