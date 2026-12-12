using EventPlatform.Application.Features.Events;
using EventPlatform.Application.Features.Halls;
using EventPlatform.Application.Features.Invitations;
using EventPlatform.Application.Features.Seating;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.Infrastructure.Persistence;

internal sealed class VenueEventStore(EventPlatformDbContext db) : IVenueEventStore
{
    public async Task<IReadOnlyList<VenueEvent>> ListAsync(Guid? venueId, DateTimeOffset now, CancellationToken cancellationToken) =>
        await WithHallNamesAsync(await Query(venueId, now).ToListAsync(cancellationToken), cancellationToken);

    public async Task<VenueEvent?> FindAsync(Guid eventId, Guid? venueId, DateTimeOffset now, CancellationToken cancellationToken) =>
        await Query(venueId, now, eventId).SingleOrDefaultAsync(cancellationToken) is { } item
            ? (await WithHallNamesAsync([item], cancellationToken))[0]
            : null;

    public async Task<EventDraftChange> CreateAsync(Event item, IReadOnlyList<Guid> hallIds, CancellationToken cancellationToken)
    {
        var venueId = item.VenueOrganizationId!.Value;
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        // Keeps the venue active until the draft is saved.
        if (!await db.LockActiveVenueAsync(venueId, cancellationToken))
            return EventDraftChange.VenueUnavailable;

        db.Events.Add(item);
        var chosen = hallIds.Count > 0 ? hallIds : await OnlyHallAsync(venueId, cancellationToken);
        // The hall locks keep their schemes as they are until the copies are saved.
        var halls = await db.LockVenueHallsAsync(venueId, chosen, cancellationToken);
        if (halls.Count != chosen.Count)
            return EventDraftChange.HallNotFound;

        foreach (var hall in halls)
            await db.AddLayoutAsync(item.Id, hall, item.CreatedByUserId!.Value, item.CreatedAtUtc, cancellationToken);

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return EventDraftChange.Done;
    }

    public Task<EventDraftChange> UpdateAsync(
        Guid eventId, Guid? venueId, string? name, DateOnly date, CancellationToken cancellationToken) =>
        ChangeAsync(eventId, venueId, evenWithOwner: true, async () =>
        {
            // The same name may come back with a new date.
            if (name is not null &&
                await db.Events.AnyAsync(item => item.Id == eventId && item.Name != name, cancellationToken) &&
                await HasOwnerAsync(eventId, cancellationToken))
                return EventDraftChange.HasOwner;

            await db.Events.Where(item => item.Id == eventId)
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(item => item.Name, item => name ?? item.Name)
                    .SetProperty(item => item.Date, date), cancellationToken);
            return EventDraftChange.Done;
        }, cancellationToken);

    public Task<EventDraftChange> DeleteAsync(
        Guid eventId, Guid? venueId, Guid actorId, DateTimeOffset now, CancellationToken cancellationToken) =>
        ChangeAsync(eventId, venueId, evenWithOwner: true, async () =>
        {
            await db.SoftDeleteEventAsync(eventId, actorId, now, cancellationToken);
            return EventDraftChange.Done;
        }, cancellationToken);

    public Task<EventDraftChange> IssueOwnerInvitationAsync(Guid? venueId, Invitation invitation, CancellationToken cancellationToken)
    {
        var eventId = invitation.EventId!.Value;
        return ChangeAsync(eventId, venueId, evenWithOwner: false, async () =>
        {
            // Locked before any invitation row, in the same order as deactivating the venue.
            var eventVenueId = await db.Events.Where(item => item.Id == eventId)
                .Select(item => item.VenueOrganizationId!.Value).SingleAsync(cancellationToken);
            if (!await db.LockActiveVenueAsync(eventVenueId, cancellationToken))
                return EventDraftChange.VenueUnavailable;

            await PendingOwnerInvitations(eventId, invitation.CreatedAtUtc).RevokeAsync(invitation.CreatedAtUtc, cancellationToken);
            db.Invitations.Add(invitation);
            await db.SaveChangesAsync(cancellationToken);
            return EventDraftChange.Done;
        }, cancellationToken);
    }

    public async Task<bool> RevokeOwnerInvitationAsync(Guid eventId, Guid? venueId, DateTimeOffset now, CancellationToken cancellationToken)
    {
        if (!await InScope(venueId).AnyAsync(item => item.Id == eventId, cancellationToken))
            return false;

        // An invitation accepted in the meantime is no longer pending and stays accepted.
        await PendingOwnerInvitations(eventId, now).RevokeAsync(now, cancellationToken);
        return true;
    }

    // Runs a change to an event in scope, by default only to a draft without an owner. The event row
    // lock serializes it with accepting an invitation (which locks the event first as well), so an
    // organizer cannot take over a draft that is being changed or deleted, and a new link and an
    // acceptance of the old one cannot both succeed.
    private async Task<EventDraftChange> ChangeAsync(
        Guid eventId, Guid? venueId, bool evenWithOwner, Func<Task<EventDraftChange>> change, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (!await db.LockEventAsync(eventId, cancellationToken) || !await InScope(venueId).AnyAsync(item => item.Id == eventId, cancellationToken))
            return EventDraftChange.NotFound;

        if (!evenWithOwner && await HasOwnerAsync(eventId, cancellationToken))
            return EventDraftChange.HasOwner;

        var result = await change();
        if (result == EventDraftChange.Done)
            await transaction.CommitAsync(cancellationToken);
        return result;
    }

    private IQueryable<Event> InScope(Guid? venueId) => db.Events.OfVenue(venueId);

    public async Task<EventDateNotice?> FindDateNoticeAsync(Guid eventId, DateOnly previousDate, CancellationToken cancellationToken)
    {
        var item = await (from e in db.Events.AsNoTracking()
                          where e.Id == eventId
                          join venue in db.Venues on e.VenueOrganizationId equals venue.Id
                          select new { e.Name, e.Date, VenueName = venue.Name })
            .SingleOrDefaultAsync(cancellationToken);
        if (item is null)
            return null;

        var emails = await (from membership in db.EventMemberships.AsNoTracking()
                            where membership.EventId == eventId && membership.IsActive && membership.Role == EventRole.Owner
                            join user in db.Users on membership.UserId equals user.Id
                            where user.IsActive
                            orderby user.Email
                            select user.Email)
            .ToListAsync(cancellationToken);
        return new EventDateNotice(eventId, item.Name, item.VenueName, previousDate, item.Date, emails);
    }

    private Task<bool> HasOwnerAsync(Guid eventId, CancellationToken cancellationToken) =>
        db.EventMemberships.AnyAsync(
            membership => membership.EventId == eventId && membership.IsActive && membership.Role == EventRole.Owner, cancellationToken);

    // Fills in the hall names and whether a hall was deleted, read apart from the events because a deleted
    // hall still names its layout (see HallsWithDeleted), and orders the halls by name.
    private async Task<IReadOnlyList<VenueEvent>> WithHallNamesAsync(IReadOnlyList<VenueEvent> items, CancellationToken cancellationToken)
    {
        var hallIds = items.SelectMany(item => item.Halls).Select(hall => hall.HallId).Distinct().ToList();
        if (hallIds.Count == 0)
            return items;

        var halls = await db.HallsWithDeleted().Where(hall => hallIds.Contains(hall.Id))
            .ToDictionaryAsync(hall => hall.Id, hall => new { hall.Name, IsDeleted = hall.DeletedAtUtc != null }, cancellationToken);
        return items.Select(item => item with
        {
            Halls = item.Halls.Select(hall => hall with { HallName = halls[hall.HallId].Name, IsHallDeleted = halls[hall.HallId].IsDeleted })
                .OrderBy(hall => hall.HallName, StringComparer.CurrentCultureIgnoreCase).ThenBy(hall => hall.LayoutId)
                .ToList()
        }).ToList();
    }

    // The hall a venue with a single hall uses without choosing (plan 8.5); none for several halls.
    private async Task<IReadOnlyList<Guid>> OnlyHallAsync(Guid venueId, CancellationToken cancellationToken)
    {
        var halls = await db.Halls.Where(hall => hall.VenueOrganizationId == venueId).Select(hall => hall.Id).Take(2).ToListAsync(cancellationToken);
        return halls.Count == 1 ? halls : [];
    }

    private IQueryable<Invitation> PendingOwnerInvitations(Guid eventId, DateTimeOffset now) =>
        db.Invitations.Pending(now).Where(invitation => invitation.Kind == InvitationKind.EventHandover && invitation.EventId == eventId);

    // Upcoming events first, the nearest on top; past events after them, the latest first, so the list
    // does not start with last season.
    private IQueryable<VenueEvent> Query(Guid? venueId, DateTimeOffset now, Guid? eventId = null)
    {
        var firstCurrentDate = Event.FirstCurrentDate(now);
        return from item in InScope(venueId).AsNoTracking()
            where eventId == null || item.Id == eventId
            join venue in db.Venues on item.VenueOrganizationId equals (Guid?)venue.Id
            orderby item.Date < firstCurrentDate, item.Date < firstCurrentDate ? DateOnly.MinValue : item.Date, item.Date descending,
                item.Name, item.Id
            select new VenueEvent(item.Id, item.Name, item.Date, item.Lifecycle, venue.Id, venue.Name, venue.IsActive, item.CreatedAtUtc,
                // Seats count only tables in use; WithHallNamesAsync fills in the hall names and whether a hall
                // was deleted, and orders the halls.
                (from layout in db.EventLayouts
                 where layout.EventId == item.Id
                 select new EventHallSummary(layout.Id, layout.HallId, "",
                     db.EventLayoutItems.Count(table => table.EventLayoutId == layout.Id && HallItemTypes.Tables.Contains(table.Type)),
                     db.EventLayoutItems.Count(table => table.EventLayoutId == layout.Id && !table.IsUnused && HallItemTypes.Tables.Contains(table.Type)),
                     db.EventLayoutItems.Where(table => table.EventLayoutId == layout.Id && !table.IsUnused && HallItemTypes.Tables.Contains(table.Type))
                         .Sum(table => table.MaxSeats ?? 0),
                     false))
                    .ToList(),
                (from membership in db.EventMemberships
                 where membership.EventId == item.Id && membership.IsActive && membership.Role == EventRole.Owner
                 join user in db.Users on membership.UserId equals user.Id
                 orderby user.DisplayName ?? user.Email, user.Id
                 select new EventOrganizer(user.Id, user.DisplayName ?? user.Email, user.Email)).ToList(),
                // The pending handover invitation (Pending() inlined: a helper call inside the projection
                // cannot be translated to SQL).
                (from invitation in db.Invitations
                 where invitation.EventId == item.Id && invitation.Kind == InvitationKind.EventHandover &&
                     invitation.AcceptedAtUtc == null && invitation.RevokedAtUtc == null && invitation.ExpiresAtUtc > now
                 join creator in db.Users on invitation.CreatedByUserId equals creator.Id
                 orderby invitation.CreatedAtUtc descending
                 select new PendingInvitation(invitation.Email, invitation.CreatedAtUtc, invitation.ExpiresAtUtc, creator.DisplayName ?? creator.Email))
                    .FirstOrDefault());
    }
}
