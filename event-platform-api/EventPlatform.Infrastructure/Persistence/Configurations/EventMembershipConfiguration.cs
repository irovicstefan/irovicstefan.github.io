using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Events;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EventPlatform.Infrastructure.Persistence.Configurations;

internal sealed class EventMembershipConfiguration : IEntityTypeConfiguration<EventMembership>
{
    public void Configure(EntityTypeBuilder<EventMembership> builder)
    {
        builder.HasKey(member => new { member.EventId, member.UserId });
        builder.Property(member => member.Role).HasConversion<string>().HasMaxLength(32);
        builder.Property(member => member.CreatedAtUtc).HasDefaultValueSql("CURRENT_TIMESTAMP");
        builder.HasOne<Event>().WithMany().HasForeignKey(member => member.EventId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<AppUser>().WithMany().HasForeignKey(member => member.UserId).OnDelete(DeleteBehavior.Restrict);
    }
}
