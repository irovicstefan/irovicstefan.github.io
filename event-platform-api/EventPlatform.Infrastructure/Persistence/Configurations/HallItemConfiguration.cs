using EventPlatform.Application.Features.Halls;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EventPlatform.Infrastructure.Persistence.Configurations;

internal sealed class HallItemConfiguration : IEntityTypeConfiguration<HallItem>
{
    public void Configure(EntityTypeBuilder<HallItem> builder)
    {
        builder.Property(item => item.Type).HasConversion<string>().HasMaxLength(32);
        builder.Property(item => item.Label).HasMaxLength(HallItem.MaxLabelLength);
        builder.HasOne<Hall>().WithMany().HasForeignKey(item => item.HallId).OnDelete(DeleteBehavior.Restrict);
        builder.IsSoftDeletable();
    }
}
