using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Venues;

namespace EventPlatform.Api.Controllers.Admin;

// A new partner venue and the address of its owner (plan 16.9).
public sealed record CreateVenueRequest(
    [Required, StringLength(VenueOrganization.MaxNameLength)] string Name,
    [Required, StringLength(VenueOrganization.MaxCityLength)] string City,
    [Required, StringLength(EmailAddresses.MaxLength)] string OwnerEmail);
