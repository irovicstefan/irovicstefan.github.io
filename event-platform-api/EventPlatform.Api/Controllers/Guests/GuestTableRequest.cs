using System.ComponentModel.DataAnnotations;

namespace EventPlatform.Api.Controllers.Guests;

// Seats one or several guests at a table of the event's halls; a missing `TableId` takes them off their table.
public sealed record GuestTableRequest(
    [Required] [MinLength(1)] IReadOnlyList<Guid>? GuestIds,
    Guid? TableId);
