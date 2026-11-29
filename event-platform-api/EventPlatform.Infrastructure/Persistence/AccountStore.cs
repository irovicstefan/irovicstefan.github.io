using EventPlatform.Application.Features.Auth;
using EventPlatform.Infrastructure.Persistence.Configurations;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace EventPlatform.Infrastructure.Persistence;

internal sealed class AccountStore(EventPlatformDbContext db, TimeProvider timeProvider) : IAccountStore
{
    public Task<AppUser?> FindAsync(Guid userId, CancellationToken cancellationToken) =>
        db.Users.AsNoTracking().SingleOrDefaultAsync(user => user.Id == userId, cancellationToken);

    public async Task<AppUser> ProvisionAsync(ExternalIdentity identity, CancellationToken cancellationToken)
    {
        var existing = db.Users.Where(user => user.Issuer == identity.Issuer && user.Subject == identity.Subject);
        var user = await existing.SingleOrDefaultAsync(cancellationToken);
        if (user is null)
        {
            var now = timeProvider.GetUtcNow();
            user = new AppUser
            {
                Issuer = identity.Issuer,
                Subject = identity.Subject,
                Email = identity.Email!,
                DisplayName = identity.DisplayName!,
                CreatedAtUtc = now,
                LastSignInAtUtc = now
            };
            db.Users.Add(user);
            try
            {
                await db.SaveChangesAsync(cancellationToken);
                return user;
            }
            catch (DbUpdateException exception) when (exception.InnerException is PostgresException
            {
                SqlState: PostgresErrorCodes.UniqueViolation,
                ConstraintName: AppUserConfiguration.IdentityIndex
            })
            {
                db.Entry(user).State = EntityState.Detached;
                user = await existing.SingleAsync(cancellationToken);
            }
        }

        if (user.IsActive)
        {
            user.Email = identity.Email!;
            user.DisplayName = identity.DisplayName!;
            user.LastSignInAtUtc = timeProvider.GetUtcNow();
            await db.SaveChangesAsync(cancellationToken);
        }

        return user;
    }
}
