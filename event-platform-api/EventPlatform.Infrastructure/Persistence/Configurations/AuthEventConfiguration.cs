using EventPlatform.Application.Features.Auth;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EventPlatform.Infrastructure.Persistence.Configurations;

internal sealed class AuthEventConfiguration : IEntityTypeConfiguration<AuthEvent>
{
    public void Configure(EntityTypeBuilder<AuthEvent> builder)
    {
        builder.Property(item => item.Kind).HasConversion<string>().HasMaxLength(32);
        builder.Property(item => item.Email).HasMaxLength(EmailAddresses.MaxLength);
        builder.Property(item => item.IpAddress).HasMaxLength(LoginChallenge.MaxIpAddressLength);
        // No foreign key to the account: the record outlives nothing it refers to, and retention
        // removes it on its own schedule.
        builder.HasIndex(item => item.OccurredAtUtc);
        builder.HasIndex(item => new { item.Email, item.OccurredAtUtc });
    }
}
