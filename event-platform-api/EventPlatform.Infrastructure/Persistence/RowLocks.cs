using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

// Row locks for write transactions. Every write that touches an event locks the event row first
// (then the venue, then invitations; a copy of a hall scheme the hall), so concurrent writes serialize
// without deadlocks. A hall is locked last: saving its scheme locks nothing else.
// Soft-deleted rows count as missing.
internal static class RowLocks
{
    internal static async Task<bool> LockEventAsync(this EventPlatformDbContext db, Guid eventId, CancellationToken cancellationToken) =>
        (await db.Database.SqlQuery<Guid>(
                $"""SELECT id AS "Value" FROM events WHERE id = {eventId} AND deleted_at_utc IS NULL FOR UPDATE""")
            .ToListAsync(cancellationToken)).Count > 0;

    // Serializes changes of one venue (status, deletion, members).
    internal static async Task<bool> LockVenueAsync(this EventPlatformDbContext db, Guid venueId, CancellationToken cancellationToken) =>
        (await db.Database.SqlQuery<Guid>(
                $"""SELECT id AS "Value" FROM venues WHERE id = {venueId} AND deleted_at_utc IS NULL FOR UPDATE""")
            .ToListAsync(cancellationToken)).Count > 0;

    // Serializes saves of one hall's scheme (its version).
    internal static async Task<bool> LockHallAsync(this EventPlatformDbContext db, Guid hallId, CancellationToken cancellationToken) =>
        (await db.Database.SqlQuery<Guid>(
                $"""SELECT id AS "Value" FROM halls WHERE id = {hallId} AND deleted_at_utc IS NULL FOR UPDATE""")
            .ToListAsync(cancellationToken)).Count > 0;

    // Keeps the venue active (and not deleted) until the transaction ends.
    internal static Task<bool> LockActiveVenueAsync(this EventPlatformDbContext db, Guid venueId, CancellationToken cancellationToken) =>
        db.Database.SqlQuery<bool>(
                $"""SELECT is_active AS "Value" FROM venues WHERE id = {venueId} AND deleted_at_utc IS NULL FOR SHARE""")
            .SingleOrDefaultAsync(cancellationToken);

    // Keeps the account active until the transaction ends.
    internal static Task<bool> LockActiveAccountAsync(this EventPlatformDbContext db, Guid userId, CancellationToken cancellationToken) =>
        db.Database.SqlQuery<bool>($"""SELECT is_active AS "Value" FROM users WHERE id = {userId} FOR SHARE""")
            .SingleOrDefaultAsync(cancellationToken);
}
