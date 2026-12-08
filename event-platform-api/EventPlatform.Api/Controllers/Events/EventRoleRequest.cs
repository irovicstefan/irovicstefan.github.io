using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Events;

namespace EventPlatform.Api.Controllers.Events;

// The new role of an event member (EVT-03).
public sealed record EventRoleRequest([Required] EventRole? Role);
