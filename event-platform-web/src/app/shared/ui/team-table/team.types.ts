// A team of an event or venue as the API returns it (Team<TRole>): active members and pending
// invitations, which share `memberLimit` seats. Roles are API role names, e.g. 'owner'.
export interface TeamMember<R extends string = string> {
  readonly userId: string;
  readonly displayName: string;
  readonly email: string;
  readonly role: R;
  readonly accountIsActive: boolean;
}

// A pending invitation and the address it was sent to.
export interface TeamInvitation<R extends string = string> {
  readonly id: string;
  readonly email: string;
  readonly role: R;
  readonly createdAtUtc: string;
  readonly expiresAtUtc: string;
  readonly createdByName: string;
}

export interface Team<R extends string = string> {
  readonly members: readonly TeamMember<R>[];
  readonly invitations: readonly TeamInvitation<R>[];
  readonly memberLimit: number;
}

// A newly issued invitation, the only response that carries its token. `emailSent` is false when the
// email could not be sent; the invitation is valid anyway and its link can be shared by hand.
export interface TeamInvitationLink<R extends string = string> {
  readonly id: string;
  readonly email: string;
  readonly token: string;
  readonly role: R;
  readonly expiresAtUtc: string;
  readonly emailSent: boolean;
}

// The platform admin adds an existing account to a venue team at once (plan 16.9): it is a member
// right away and gets a notice by email instead of an invitation. `emailSent` is false when the notice
// could not be sent; the membership is saved anyway.
export interface TeamMemberAdded<R extends string = string> {
  readonly member: TeamMember<R>;
  readonly emailSent: boolean;
}

// What adding someone to a team results in: an invitation, or (admin only) a member added at once.
export type TeamInviteResult<R extends string = string> = TeamInvitationLink<R> | TeamMemberAdded<R>;

export interface TeamRoleChange<R extends string = string> {
  readonly member: TeamMember<R>;
  readonly role: R;
}
