using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Guests;
using EventPlatform.Application.Features.Seating;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EventPlatform.Infrastructure.Persistence.Configurations;

internal sealed class GuestConfiguration : IEntityTypeConfiguration<Guest>
{
    public void Configure(EntityTypeBuilder<Guest> builder)
    {
        builder.Property(guest => guest.Name).HasMaxLength(Guest.MaxNameLength);
        builder.Property(guest => guest.Category).HasConversion<string>().HasMaxLength(32);
        builder.Property(guest => guest.Status).HasConversion<string>().HasMaxLength(32);
        builder.Property(guest => guest.Meal).HasConversion<string>().HasMaxLength(32);
        builder.Property(guest => guest.MealNote).HasMaxLength(Guest.MaxMealNoteLength);
        builder.Property(guest => guest.VenueNote).HasMaxLength(Guest.MaxNoteLength);
        builder.Property(guest => guest.PrivateNote).HasMaxLength(Guest.MaxNoteLength);
        builder.HasOne<Event>().WithMany().HasForeignKey(guest => guest.EventId).OnDelete(DeleteBehavior.Restrict);
        // Tables are only soft-deleted, and not while guests are seated at them (EventLayoutStore).
        builder.HasOne<EventLayoutItem>().WithMany().HasForeignKey(guest => guest.TableId).OnDelete(DeleteBehavior.Restrict);
        builder.IsSoftDeletable();
    }
}
