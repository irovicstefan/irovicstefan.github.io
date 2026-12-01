namespace EventPlatform.Application.Features.Events;

// Lifecycle only (plan 7.3): payment, the guest page and seating approval are separate dimensions.
public enum EventLifecycle
{
    Draft = 1,
    Active = 2,
    Completed = 3,
    Cancelled = 4,
    Archived = 5
}
