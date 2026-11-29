using EventPlatform.Application.Features.Auth;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EventPlatform.Infrastructure.Persistence.Configurations;

internal sealed class AppUserConfiguration : IEntityTypeConfiguration<AppUser>
{
    internal const string IdentityIndex = "ux_users_issuer_subject";

    public void Configure(EntityTypeBuilder<AppUser> builder)
    {
        builder.Property(user => user.Issuer).HasMaxLength(255);
        builder.Property(user => user.Subject).HasMaxLength(255);
        builder.Property(user => user.Email).HasMaxLength(320);
        builder.Property(user => user.DisplayName).HasMaxLength(320);
        builder.Property(user => user.PlatformRole).HasConversion<string>().HasMaxLength(32);
        builder.HasIndex(user => new { user.Issuer, user.Subject }).IsUnique().HasDatabaseName(IdentityIndex);
    }
}
