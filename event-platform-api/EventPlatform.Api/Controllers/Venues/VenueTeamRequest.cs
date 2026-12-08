using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Venues;

namespace EventPlatform.Api.Controllers.Venues;

// Someone for a venue team, by address and role (VEN-12, plan 16.9): invited by email, or in the admin
// portal added at once when an account has this address.
public sealed record VenueTeamRequest(
    [Required, StringLength(EmailAddresses.MaxLength)] string Email,
    [Required] VenueRole? Role);
