using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Halls;

namespace EventPlatform.Api.Controllers.Seating;

// The venue's whole scheme of one hall of an event, in the shape of the hall editor: grid size and every table and
// landmark (an item's id is the event item's id). `Version` is the one the editor loaded; a layout
// saved or copied meanwhile makes the save fail with 409 EVENT_LAYOUT_CHANGED.
public sealed record EventLayoutRequest(
    [Range(1, int.MaxValue)] int Version,
    [Range(Hall.MinGridSize, Hall.MaxGridSize)] int Columns,
    [Range(Hall.MinGridSize, Hall.MaxGridSize)] int Rows,
    [Required] IReadOnlyList<HallLayoutItem> Items);
