import { Observable } from 'rxjs';
import { Team, TeamInviteResult } from '../../shared/ui/team-table/team.types';

// The API of one team (an event's or a venue's, in its portal or in the admin portal), built by the
// feature's data-access service. Every change answers with the updated team.
export interface TeamClient<R extends string = string> {
  get(): Observable<Team<R>>;
  // An invitation by email; the admin's venue team may add an existing account at once instead.
  invite(email: string, role: R): Observable<TeamInviteResult<R>>;
  revokeInvitation(invitationId: string): Observable<Team<R>>;
  setMemberRole(userId: string, role: R): Observable<Team<R>>;
  removeMember(userId: string): Observable<Team<R>>;
}
