using System.ComponentModel.DataAnnotations;

namespace EventPlatform.Api.Controllers.Seating;

// Takes the hall's newer scheme. `Version` is the layout version the caller loaded; a layout changed
// meanwhile makes it fail with 409 EVENT_LAYOUT_CHANGED.
public sealed record EventRetakeRequest([Range(1, int.MaxValue)] int Version);
