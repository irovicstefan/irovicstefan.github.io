using EventPlatform.Application.Features.Auth;
using EventPlatform.Infrastructure.Persistence.Configurations;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace EventPlatform.Infrastructure.Persistence;

internal sealed class AccountStore(EventPlatformDbContext db) : IAccountStore
{
    public Task<AppUser?> FindAsync(Guid userId, CancellationToken cancellationToken) =>
        db.Users.AsNoTracking().SingleOrDefaultAsync(user => user.Id == userId, cancellationToken);

    public Task<AppUser?> FindByEmailAsync(string email, CancellationToken cancellationToken) =>
        db.Users.AsNoTracking().SingleOrDefaultAsync(user => user.Email == email, cancellationToken);

    public async Task<AppUser?> SetDisplayNameAsync(Guid userId, string displayName, CancellationToken cancellationToken)
    {
        var user = await db.Users.SingleOrDefaultAsync(user => user.Id == userId, cancellationToken);
        if (user is null)
            return null;

        user.DisplayName = displayName;
        await db.SaveChangesAsync(cancellationToken);
        return user;
    }

    public async Task<AppUser> SignInAsync(string email, bool grantAdmin, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var user = await db.Users.SingleOrDefaultAsync(user => user.Email == email, cancellationToken);
        if (user is null)
        {
            user = new AppUser { Email = email, CreatedAtUtc = now };
            db.Users.Add(user);
            try
            {
                await db.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException exception) when (exception.InnerException is PostgresException
            {
                SqlState: PostgresErrorCodes.UniqueViolation,
                ConstraintName: AppUserConfiguration.EmailIndex
            })
            {
                // The same address signed in twice at once: the other request created the account.
                db.Entry(user).State = EntityState.Detached;
                user = await db.Users.SingleAsync(user => user.Email == email, cancellationToken);
            }
        }

        if (!user.IsActive)
            return user;

        // The bootstrap admin only while the platform has no active admin; later admins are assigned
        // in the admin portal, and a removed bootstrap admin does not get the role back.
        if (grantAdmin && user.PlatformRole is null &&
            !await db.Users.AnyAsync(other => other.PlatformRole == PlatformRole.Admin && other.IsActive, cancellationToken))
            user.PlatformRole = PlatformRole.Admin;

        user.LastSignInAtUtc = now;
        await db.SaveChangesAsync(cancellationToken);
        return user;
    }
}
