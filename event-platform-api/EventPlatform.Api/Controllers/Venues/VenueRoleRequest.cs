using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Venues;

namespace EventPlatform.Api.Controllers.Venues;

// The role of a venue invitation or of a venue member (VEN-12).
public sealed record VenueRoleRequest([Required] VenueRole? Role);
