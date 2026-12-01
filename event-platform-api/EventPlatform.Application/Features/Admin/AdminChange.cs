namespace EventPlatform.Application.Features.Admin;

// Outcome of an atomic admin write; AdminService maps it to an application error.
public enum AdminChange
{
    Done,
    NotFound,
    ActorNotAdmin,
    AccountUnavailable,
    HasEvents
}
