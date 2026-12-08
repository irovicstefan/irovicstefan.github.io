using EventPlatform.Application.Features.Auth;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EventPlatform.Infrastructure.Persistence.Configurations;

internal sealed class LoginChallengeConfiguration : IEntityTypeConfiguration<LoginChallenge>
{
    public void Configure(EntityTypeBuilder<LoginChallenge> builder)
    {
        builder.Property(challenge => challenge.Email).HasMaxLength(EmailAddresses.MaxLength);
        builder.Property(challenge => challenge.CodeHash).HasMaxLength(32);
        builder.Property(challenge => challenge.TokenHash).HasMaxLength(32);
        builder.Property(challenge => challenge.ReturnUrl).HasMaxLength(LoginChallenge.MaxReturnUrlLength);
        builder.Property(challenge => challenge.RequestedFromIp).HasMaxLength(LoginChallenge.MaxIpAddressLength);
        builder.HasIndex(challenge => challenge.TokenHash).IsUnique();
        // Requests and wrong codes per address in a time window (rate limits, locking).
        builder.HasIndex(challenge => new { challenge.Email, challenge.CreatedAtUtc });
    }
}
