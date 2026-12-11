using System.ComponentModel.DataAnnotations;

namespace EventPlatform.Api.Controllers.Seating;

// "We do not use this table" for the event, or back in use.
public sealed record EventTableUnusedRequest([Required] bool? IsUnused);
