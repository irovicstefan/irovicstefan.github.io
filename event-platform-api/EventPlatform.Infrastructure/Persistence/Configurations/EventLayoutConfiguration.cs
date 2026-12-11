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
        // One layout per event; it lives as long as the event (deleted events are filtered by the event).
        builder.HasKey(layout => layout.EventId);
        builder.HasOne<Event>().WithOne().HasForeignKey<EventLayout>(layout => layout.EventId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<Hall>().WithMany().HasForeignKey(layout => layout.HallId).OnDelete(DeleteBehavior.Restrict);
    }
}
