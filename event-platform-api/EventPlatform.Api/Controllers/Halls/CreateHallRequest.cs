using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Halls;

namespace EventPlatform.Api.Controllers.Halls;

// A new hall with an empty grid; the grid size defaults to Hall.DefaultColumns × Hall.DefaultRows.
public sealed record CreateHallRequest(
    [Required, StringLength(Hall.MaxNameLength)] string Name,
    [StringLength(Hall.MaxLevelLength)] string? Level,
    bool IsStepFree,
    [StringLength(Hall.MaxNotesLength)] string? Notes,
    [Range(Hall.MinGridSize, Hall.MaxGridSize)] int? Columns,
    [Range(Hall.MinGridSize, Hall.MaxGridSize)] int? Rows);
