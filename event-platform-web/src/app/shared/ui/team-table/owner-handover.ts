import { TeamInvitation, TeamMember } from './team.types';

// The handover of an event to its organizer, as rows of the team table: the organizers (owners) and
// the one pending owner invitation, which exists only while the event has no owner. Its id is fixed,
// because the API revokes the handover by event, not by invitation.
export const handoverInvitationId = 'handover';

export function ownerHandover(
  organizers: readonly { readonly userId: string; readonly displayName: string; readonly email: string }[],
  pending: { readonly email: string; readonly createdAtUtc: string; readonly expiresAtUtc: string; readonly createdByName: string } | null,
): { readonly members: readonly TeamMember[]; readonly invitations: readonly TeamInvitation[] } {
  return {
    members: organizers.map(({ userId, displayName, email }) => ({ userId, displayName, email, role: 'owner', accountIsActive: true })),
    invitations: pending ? [{ id: handoverInvitationId, role: 'owner', ...pending }] : [],
  };
}
