import { HttpClient, HttpContext } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { APP_CONFIG } from '../../../core/config/app-config';
import { REQUIRES_SESSION } from '../../../core/auth/session-expired.interceptor';
import { VenueProfile } from '../../../core/venues/venue-profile';
import { EventRole } from '../../../core/workspaces/workspace.types';
import { Team, TeamInvitationLink } from '../../../shared/ui/team-table/team.types';

export interface EventSummary {
  readonly id: string;
  readonly name: string;
  // "yyyy-MM-dd"
  readonly date: string;
  readonly role: EventRole;
}

export interface EventDetailsRequest {
  readonly name: string;
  readonly date: string;
}

@Service()
export class EventsApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(APP_CONFIG).apiUrl}/events`;
  private readonly options = { context: new HttpContext().set(REQUIRES_SESSION, true) };

  get(eventId: string) {
    return this.http.get<EventSummary>(this.eventUrl(eventId), this.options);
  }

  // Where the event takes place (VEN-01), for every member; 404 when it has no venue.
  getVenue(eventId: string) {
    return this.http.get<VenueProfile>(`${this.eventUrl(eventId)}/venue`, this.options);
  }

  // Owner only.
  update(eventId: string, request: EventDetailsRequest) {
    return this.http.put<EventSummary>(this.eventUrl(eventId), request, this.options);
  }

  // Owner only; soft delete.
  delete(eventId: string) {
    return this.http.delete<void>(this.eventUrl(eventId), this.options);
  }

  // Collaborators (EVT-03), owner only. Each change answers with the updated team.
  getTeam(eventId: string) {
    return this.http.get<Team<EventRole>>(`${this.eventUrl(eventId)}/team`, this.options);
  }

  // Emails the invitation; one pending to the same address is replaced (also to send it again).
  invite(eventId: string, email: string, role: EventRole) {
    return this.http.post<TeamInvitationLink<EventRole>>(`${this.eventUrl(eventId)}/invitations`, { email, role }, this.options);
  }

  revokeInvitation(eventId: string, invitationId: string) {
    return this.http.delete<Team<EventRole>>(`${this.eventUrl(eventId)}/invitations/${encodeURIComponent(invitationId)}`, this.options);
  }

  setMemberRole(eventId: string, userId: string, role: EventRole) {
    return this.http.put<Team<EventRole>>(`${this.eventUrl(eventId)}/members/${encodeURIComponent(userId)}`, { role }, this.options);
  }

  removeMember(eventId: string, userId: string) {
    return this.http.delete<Team<EventRole>>(`${this.eventUrl(eventId)}/members/${encodeURIComponent(userId)}`, this.options);
  }

  private eventUrl(eventId: string): string {
    return `${this.url}/${encodeURIComponent(eventId)}`;
  }
}
