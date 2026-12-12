using System.ComponentModel.DataAnnotations;

namespace EventPlatform.Api.Controllers.Seating;

// Copies the hall's current scheme again (its newer scheme, or a reset of the copy). `Version` is the layout version the caller loaded; a layout changed
// meanwhile makes it fail with 409 EVENT_LAYOUT_CHANGED.
public sealed record EventRetakeRequest([Range(1, int.MaxValue)] int Version);
