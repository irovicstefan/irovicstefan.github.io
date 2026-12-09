using EventPlatform.Application.Features.Teams;

namespace EventPlatform.Application.Features.Events;

// The collaborators of one event and their invitations (see ITeamStore).
public interface IEventTeamStore : ITeamStore<EventRole>;
