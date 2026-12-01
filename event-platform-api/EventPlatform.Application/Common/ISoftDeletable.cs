namespace EventPlatform.Application.Common;

// Deleting in the application is always logical (plan 17.3): the row stays as a record and a
// global query filter hides it from every query. Stores set both values in one update, under the
// lock of the row. Permanently removing personal data is a separate retention step (AC-24).
public interface ISoftDeletable
{
    DateTimeOffset? DeletedAtUtc { get; }
    Guid? DeletedByUserId { get; }
}
