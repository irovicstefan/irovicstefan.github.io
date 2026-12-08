using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Halls;

namespace EventPlatform.Api.Controllers.Halls;

// The whole scheme: grid size and every table and landmark. `Version` is the one the editor loaded;
// a scheme saved meanwhile by someone else makes the save fail with 409 HALL_CHANGED.
public sealed record HallLayoutRequest(
    [Range(1, int.MaxValue)] int Version,
    [Range(Hall.MinGridSize, Hall.MaxGridSize)] int Columns,
    [Range(Hall.MinGridSize, Hall.MaxGridSize)] int Rows,
    [Required] IReadOnlyList<HallLayoutItem> Items);
