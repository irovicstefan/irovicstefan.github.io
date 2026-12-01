namespace EventPlatform.Application.Features.Teams;

// An active membership; the account itself may be deactivated.
public sealed record TeamMember<TRole>(Guid UserId, string DisplayName, string Email, TRole Role, bool AccountIsActive)
    where TRole : struct, Enum;
