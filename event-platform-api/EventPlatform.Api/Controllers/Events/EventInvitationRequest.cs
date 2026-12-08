using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Auth;
using EventPlatform.Application.Features.Events;

namespace EventPlatform.Api.Controllers.Events;

// A collaborator invitation: the address it is emailed to and the role (EVT-03, plan 16.9).
public sealed record EventInvitationRequest(
    [Required, StringLength(EmailAddresses.MaxLength)] string Email,
    [Required] EventRole? Role);
