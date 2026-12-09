using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Invitations;
using EventPlatform.Application.Features.Venues;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EventPlatform.Infrastructure.Persistence.Configurations;

internal sealed class InvitationConfiguration : IEntityTypeConfiguration<Invitation>
{
    public void Configure(EntityTypeBuilder<Invitation> builder)
    {
        // Exactly one target, matching the kind; a handover always makes an owner.
        builder.ToTable(table => table.HasCheckConstraint("ck_invitations_target",
            "(kind IN ('EventHandover', 'EventTeam') AND event_id IS NOT NULL AND event_role IS NOT NULL AND " +
            "venue_organization_id IS NULL AND venue_role IS NULL AND (kind = 'EventTeam' OR event_role = 'Owner')) OR " +
            "(kind = 'VenueTeam' AND event_id IS NULL AND event_role IS NULL AND venue_organization_id IS NOT NULL AND venue_role IS NOT NULL)"));
        builder.Property(invitation => invitation.Kind).HasConversion<string>().HasMaxLength(32);
        builder.Property(invitation => invitation.TokenHash).HasMaxLength(32);
        builder.HasIndex(invitation => invitation.TokenHash).IsUnique();
        builder.Property(invitation => invitation.Email).HasMaxLength(EmailAddresses.MaxLength);
        builder.Property(invitation => invitation.EventRole).HasConversion<string>().HasMaxLength(32);
        builder.Property(invitation => invitation.VenueRole).HasConversion<string>().HasMaxLength(32);
        builder.HasOne<Event>().WithMany().HasForeignKey(invitation => invitation.EventId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<VenueOrganization>().WithMany().HasForeignKey(invitation => invitation.VenueOrganizationId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<AppUser>().WithMany().HasForeignKey(invitation => invitation.CreatedByUserId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<AppUser>().WithMany().HasForeignKey(invitation => invitation.AcceptedByUserId).OnDelete(DeleteBehavior.Restrict);
    }
}
