using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Auth;

namespace EventPlatform.Api.Controllers.Events;

// The handover invitation of an event: the organizer's address it is emailed to (plan 7.1, 16.9).
public sealed record OwnerInvitationRequest([Required, StringLength(EmailAddresses.MaxLength)] string Email);
