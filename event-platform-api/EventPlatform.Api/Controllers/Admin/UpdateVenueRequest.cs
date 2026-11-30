using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Venues;

namespace EventPlatform.Api.Controllers.Admin;

public sealed record UpdateVenueRequest(
    [Required, StringLength(VenueOrganization.MaxNameLength)] string Name,
    [Required, StringLength(VenueOrganization.MaxCityLength)] string City);
