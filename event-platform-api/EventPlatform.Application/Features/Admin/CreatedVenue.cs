namespace EventPlatform.Application.Features.Admin;

public sealed record CreatedVenue(Guid Id, string Name, string City, Guid OwnerUserId);
