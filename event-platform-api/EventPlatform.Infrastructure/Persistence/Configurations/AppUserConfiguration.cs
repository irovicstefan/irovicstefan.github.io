using EventPlatform.Application.Features.Auth;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EventPlatform.Infrastructure.Persistence.Configurations;

internal sealed class AppUserConfiguration : IEntityTypeConfiguration<AppUser>
{
    internal const string EmailIndex = "ux_users_email";

    public void Configure(EntityTypeBuilder<AppUser> builder)
    {
        builder.Property(user => user.Email).HasMaxLength(EmailAddresses.MaxLength);
        builder.Property(user => user.DisplayName).HasMaxLength(AppUser.MaxDisplayNameLength);
        builder.Property(user => user.PlatformRole).HasConversion<string>().HasMaxLength(32);
        builder.Property(user => user.CreatedAtUtc).HasDefaultValueSql("CURRENT_TIMESTAMP");
        // Addresses are stored normalized, so a plain unique index is one account per mailbox.
        builder.HasIndex(user => user.Email).IsUnique().HasDatabaseName(EmailIndex);
    }
}
