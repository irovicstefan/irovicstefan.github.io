using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Venues;

namespace EventPlatform.Api.Controllers.Admin;

// Name and city (admin only) and the profile the venue owners also maintain (VEN-01).
public sealed record UpdateVenueRequest(
    [Required, StringLength(VenueOrganization.MaxNameLength)] string Name,
    [Required, StringLength(VenueOrganization.MaxCityLength)] string City,
    [StringLength(VenueOrganization.MaxAddressLength)] string? Address,
    [StringLength(VenueOrganization.MaxPhoneLength)] string? Phone,
    [StringLength(VenueOrganization.MaxEmailLength)] string? Email,
    [StringLength(VenueOrganization.MaxDescriptionLength)] string? Description,
    [StringLength(VenueOrganization.MaxArrivalInfoLength)] string? ArrivalInfo);
