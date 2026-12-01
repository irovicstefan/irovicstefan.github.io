using EventPlatform.Application.Features.Venues;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EventPlatform.Infrastructure.Persistence.Configurations;

internal sealed class VenueConfiguration : IEntityTypeConfiguration<VenueOrganization>
{
    public void Configure(EntityTypeBuilder<VenueOrganization> builder)
    {
        builder.Property(venue => venue.Name).HasMaxLength(VenueOrganization.MaxNameLength);
        builder.Property(venue => venue.City).HasMaxLength(VenueOrganization.MaxCityLength);
        // Existing venues stay active when the column is added; true is the store default, so only
        // false has to be sent (the sentinel tells EF which value means "use the default").
        builder.Property(venue => venue.IsActive).HasDefaultValue(true).HasSentinel(true);
        builder.Property(venue => venue.CreatedAtUtc).HasDefaultValueSql("CURRENT_TIMESTAMP");
        builder.IsSoftDeletable();
    }
}
