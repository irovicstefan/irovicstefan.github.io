using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Venues;

namespace EventPlatform.Api.Controllers.Admin;

public sealed record SetVenueMemberRequest([Required] VenueRole? Role);
