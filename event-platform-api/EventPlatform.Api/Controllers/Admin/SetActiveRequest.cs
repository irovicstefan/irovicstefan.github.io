using System.ComponentModel.DataAnnotations;

namespace EventPlatform.Api.Controllers.Admin;

// Nullable and required: a missing value is rejected instead of being read as false (deactivate).
public sealed record SetActiveRequest([Required] bool? IsActive);
