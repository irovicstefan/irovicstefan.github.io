using System.ComponentModel.DataAnnotations;

namespace EventPlatform.Api.Controllers.Guests;

// The guests a bulk action applies to.
public sealed record GuestIdsRequest([Required] [MinLength(1)] IReadOnlyList<Guid>? GuestIds);
