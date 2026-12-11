using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Seating;

namespace EventPlatform.Api.Controllers.Seating;

// The organizer's name of a table for this event; blank removes it.
public sealed record EventTableNameRequest([StringLength(EventLayoutItem.MaxNameLength)] string? Name);
