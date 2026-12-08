using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Venues;

namespace EventPlatform.Api.Controllers.Venues;

// The venue profile its owners maintain (VEN-01); every field is optional.
public sealed record VenueProfileRequest(
    [StringLength(VenueOrganization.MaxAddressLength)] string? Address,
    [StringLength(VenueOrganization.MaxPhoneLength)] string? Phone,
    [StringLength(VenueOrganization.MaxEmailLength)] string? Email,
    [StringLength(VenueOrganization.MaxDescriptionLength)] string? Description,
    [StringLength(VenueOrganization.MaxArrivalInfoLength)] string? ArrivalInfo);
