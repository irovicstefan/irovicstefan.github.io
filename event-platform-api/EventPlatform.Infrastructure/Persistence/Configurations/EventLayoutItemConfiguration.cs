using EventPlatform.Application.Features.Halls;
using EventPlatform.Application.Features.Seating;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EventPlatform.Infrastructure.Persistence.Configurations;

internal sealed class EventLayoutItemConfiguration : IEntityTypeConfiguration<EventLayoutItem>
{
    public void Configure(EntityTypeBuilder<EventLayoutItem> builder)
    {
        builder.Property(item => item.Type).HasConversion<string>().HasMaxLength(32);
        builder.Property(item => item.Label).HasMaxLength(HallItem.MaxLabelLength);
        builder.Property(item => item.Name).HasMaxLength(EventLayoutItem.MaxNameLength);
        builder.HasOne<EventLayout>().WithMany().HasForeignKey(item => item.EventLayoutId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<HallItem>().WithMany().HasForeignKey(item => item.SourceItemId).OnDelete(DeleteBehavior.Restrict);
        builder.IsSoftDeletable();
    }
}
