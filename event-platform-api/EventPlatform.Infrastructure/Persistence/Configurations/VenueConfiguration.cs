using EventPlatform.Application.Features.Venues;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EventPlatform.Infrastructure.Persistence.Configurations;

internal sealed class VenueConfiguration : IEntityTypeConfiguration<VenueOrganization>
{
    public void Configure(EntityTypeBuilder<VenueOrganization> builder)
    {
        builder.Property(venue => venue.Name).HasMaxLength(200);
        builder.Property(venue => venue.City).HasMaxLength(120);
        builder.Property(venue => venue.CreatedAtUtc).HasDefaultValueSql("CURRENT_TIMESTAMP");
    }
}
