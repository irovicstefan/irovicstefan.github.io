using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Halls;
using EventPlatform.Application.Features.Seating;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EventPlatform.Infrastructure.Persistence.Configurations;

internal sealed class EventLayoutConfiguration : IEntityTypeConfiguration<EventLayout>
{
    public void Configure(EntityTypeBuilder<EventLayout> builder)
    {
        builder.HasOne<Event>().WithMany().HasForeignKey(layout => layout.EventId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<Hall>().WithMany().HasForeignKey(layout => layout.HallId).OnDelete(DeleteBehavior.Restrict);
        // One copy of a hall per event; a removed copy does not count, so the hall can be added again.
        builder.HasIndex(layout => new { layout.EventId, layout.HallId }).IsUnique().HasFilter("deleted_at_utc IS NULL");
        builder.IsSoftDeletable();
    }
}
