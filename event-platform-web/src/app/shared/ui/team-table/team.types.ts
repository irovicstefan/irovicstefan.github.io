// A team of an event or venue as the API returns it (Team<TRole>): active members and pending
// invitations, which share `memberLimit` seats. Roles are API role names, e.g. 'owner'.
export interface TeamMember<R extends string = string> {
  readonly userId: string;
  readonly displayName: string;
  readonly email: string;
  readonly role: R;
  readonly accountIsActive: boolean;
}

export interface TeamInvitation<R extends string = string> {
  readonly id: string;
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

// A newly issued invitation, the only response that carries its token.
export interface TeamInvitationLink<R extends string = string> {
  readonly id: string;
  readonly token: string;
  readonly role: R;
  readonly expiresAtUtc: string;
}

export interface TeamRoleChange<R extends string = string> {
  readonly member: TeamMember<R>;
  readonly role: R;
}
