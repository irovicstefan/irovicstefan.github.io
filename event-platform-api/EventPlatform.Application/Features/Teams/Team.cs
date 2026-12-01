namespace EventPlatform.Application.Features.Teams;

// The active members of an event or venue and its pending invitations. Every member and every
// pending invitation takes one of `MemberLimit` seats.
public sealed record Team<TRole>(
    IReadOnlyList<TeamMember<TRole>> Members,
    IReadOnlyList<TeamInvitation<TRole>> Invitations,
    int MemberLimit) where TRole : struct, Enum;
