namespace EventPlatform.Application.Features.Seating;

// The hall an event's layout was copied from. `HasNewerScheme`: the venue saved the hall's scheme after
// the copy, so it may take the scheme again; never true for a deleted hall. `IsDeleted`: the venue
// deleted the hall; the event keeps its copy.
public sealed record EventLayoutHall(Guid Id, string Name, string? Level, bool IsStepFree, bool HasNewerScheme, bool IsDeleted);
