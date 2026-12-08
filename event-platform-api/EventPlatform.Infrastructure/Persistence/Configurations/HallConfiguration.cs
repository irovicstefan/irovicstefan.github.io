using EventPlatform.Application.Features.Halls;
using EventPlatform.Application.Features.Venues;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EventPlatform.Infrastructure.Persistence.Configurations;

internal sealed class HallConfiguration : IEntityTypeConfiguration<Hall>
{
    public void Configure(EntityTypeBuilder<Hall> builder)
    {
        builder.Property(hall => hall.Name).HasMaxLength(Hall.MaxNameLength);
        builder.Property(hall => hall.Level).HasMaxLength(Hall.MaxLevelLength);
        builder.Property(hall => hall.Notes).HasMaxLength(Hall.MaxNotesLength);
        builder.Property(hall => hall.CreatedAtUtc).HasDefaultValueSql("CURRENT_TIMESTAMP");
        builder.HasOne<VenueOrganization>().WithMany().HasForeignKey(hall => hall.VenueOrganizationId).OnDelete(DeleteBehavior.Restrict);
        builder.IsSoftDeletable();
    }
}
