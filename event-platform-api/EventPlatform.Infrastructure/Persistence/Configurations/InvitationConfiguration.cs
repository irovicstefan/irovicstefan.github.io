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
        // Exactly one target: an event role or a venue role.
        builder.ToTable(table => table.HasCheckConstraint("ck_invitations_target",
            "(event_id IS NOT NULL AND event_role IS NOT NULL AND venue_organization_id IS NULL AND venue_role IS NULL) OR " +
            "(event_id IS NULL AND event_role IS NULL AND venue_organization_id IS NOT NULL AND venue_role IS NOT NULL)"));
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
