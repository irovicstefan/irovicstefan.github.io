using System.ComponentModel.DataAnnotations;
using EventPlatform.Application.Features.Events;

namespace EventPlatform.Api.Controllers.Events;

// The role of a collaborator invitation or of a member (EVT-03).
public sealed record EventRoleRequest([Required] EventRole? Role);
