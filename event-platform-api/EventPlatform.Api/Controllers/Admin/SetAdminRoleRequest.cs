using System.ComponentModel.DataAnnotations;

namespace EventPlatform.Api.Controllers.Admin;

public sealed record SetAdminRoleRequest([Required] bool? IsAdmin);
