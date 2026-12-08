namespace EventPlatform.Application.Features.Admin;

public sealed record AdminVenueSummary(
    Guid Id,
    string Name,
    string City,
    bool IsActive,
    DateTimeOffset CreatedAtUtc,
    IReadOnlyList<AdminVenueOwner> Owners,
    // Addresses of pending owner invitations, e.g. of a new venue whose owner has not accepted yet.
    IReadOnlyList<string> PendingOwnerEmails);
