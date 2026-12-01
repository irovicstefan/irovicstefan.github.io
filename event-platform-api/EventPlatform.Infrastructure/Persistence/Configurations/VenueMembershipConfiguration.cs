using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Venues;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EventPlatform.Infrastructure.Persistence.Configurations;

internal sealed class VenueMembershipConfiguration : IEntityTypeConfiguration<VenueMembership>
{
    public void Configure(EntityTypeBuilder<VenueMembership> builder)
    {
        builder.HasKey(member => new { member.VenueOrganizationId, member.UserId });
        builder.Property(member => member.Role).HasConversion<string>().HasMaxLength(32);
        builder.Property(member => member.CreatedAtUtc).HasDefaultValueSql("CURRENT_TIMESTAMP");
        builder.HasOne<VenueOrganization>().WithMany().HasForeignKey(member => member.VenueOrganizationId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<AppUser>().WithMany().HasForeignKey(member => member.UserId).OnDelete(DeleteBehavior.Restrict);
    }
}
