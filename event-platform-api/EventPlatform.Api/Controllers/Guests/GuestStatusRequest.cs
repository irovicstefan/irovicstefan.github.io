using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Guests;

namespace EventPlatform.Api.Controllers.Guests;

// One status for one or several guests (a bulk action on the list).
public sealed record GuestStatusRequest([Required] [MinLength(1)] IReadOnlyList<Guid>? GuestIds, [Required] GuestStatus? Status);
