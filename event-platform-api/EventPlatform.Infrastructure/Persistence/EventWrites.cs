using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

// Writes shared by the venue/admin and organizer paths. Callers hold the event row lock
// (RowLocks.LockEventAsync) in their transaction.
internal static class EventWrites
{
    internal static Task<int> UpdateEventDetailsAsync(
        this EventPlatformDbContext db, Guid eventId, string name, DateOnly date, CancellationToken cancellationToken) =>
        db.Events.Where(item => item.Id == eventId)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(item => item.Name, name)
                .SetProperty(item => item.Date, date), cancellationToken);

    // Soft delete; every pending invitation to the event stops working with it. Memberships stay as
    // a record but grant nothing, because the event is filtered out.
    internal static async Task SoftDeleteEventAsync(
        this EventPlatformDbContext db, Guid eventId, Guid actorId, DateTimeOffset now, CancellationToken cancellationToken)
    {
        await db.Events.Where(item => item.Id == eventId)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(item => item.DeletedAtUtc, now)
                .SetProperty(item => item.DeletedByUserId, actorId), cancellationToken);
        await db.Invitations.Pending(now).Where(invitation => invitation.EventId == eventId).RevokeAsync(now, cancellationToken);
    }
}
