using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Halls;

namespace EventPlatform.Api.Controllers.Halls;

public sealed record HallDetailsRequest(
    [Required, StringLength(Hall.MaxNameLength)] string Name,
    [StringLength(Hall.MaxLevelLength)] string? Level,
    bool IsStepFree,
    [StringLength(Hall.MaxNotesLength)] string? Notes);
