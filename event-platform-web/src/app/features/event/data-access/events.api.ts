import { HttpClient, HttpContext } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { REQUIRES_SESSION } from '../../../core/auth/session-expired.interceptor';
import { APP_CONFIG } from '../../../core/config/app-config';
import { EventLayoutDetail } from '../../../core/events/layout/event-layout.types';
import { TeamClient } from '../../../core/teams/team-client';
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

  // The event's table layout (plan 8.5), for every member; 404 while the venue has not chosen the hall.
  getLayout(eventId: string) {
    return this.http.get<EventLayoutDetail>(`${this.eventUrl(eventId)}/layout`, this.options);
  }

  // "We do not use this table", and back; owners and editors. Answers with the whole layout.
  setTableUnused(eventId: string, tableId: string, isUnused: boolean) {
    return this.http.put<EventLayoutDetail>(`${this.tableUrl(eventId, tableId)}/unused`, { isUnused }, this.options);
  }

  // The table's name for this event (e.g. "Photographers and band"), null removes it; owners and editors.
  setTableName(eventId: string, tableId: string, name: string | null) {
    return this.http.put<EventLayoutDetail>(`${this.tableUrl(eventId, tableId)}/name`, { name }, this.options);
  }

  // Owner only.
  update(eventId: string, request: EventDetailsRequest) {
    return this.http.put<EventSummary>(this.eventUrl(eventId), request, this.options);
  }

  // Owner only; soft delete.
  delete(eventId: string) {
    return this.http.delete<void>(this.eventUrl(eventId), this.options);
  }

  // Collaborators (EVT-03), owners only. An invitation is emailed and replaces a pending one to the
  // same address (also to send it again); each change answers with the updated team.
  team(eventId: string): TeamClient<EventRole> {
    const url = this.eventUrl(eventId);
    return {
      get: () => this.http.get<Team<EventRole>>(`${url}/team`, this.options),
      invite: (email, role) => this.http.post<TeamInvitationLink<EventRole>>(`${url}/invitations`, { email, role }, this.options),
      revokeInvitation: (id) => this.http.delete<Team<EventRole>>(`${url}/invitations/${encodeURIComponent(id)}`, this.options),
      setMemberRole: (userId, role) =>
        this.http.put<Team<EventRole>>(`${url}/members/${encodeURIComponent(userId)}`, { role }, this.options),
      removeMember: (userId) => this.http.delete<Team<EventRole>>(`${url}/members/${encodeURIComponent(userId)}`, this.options),
    };
  }

  private eventUrl(eventId: string): string {
    return `${this.url}/${encodeURIComponent(eventId)}`;
  }

  private tableUrl(eventId: string, tableId: string): string {
    return `${this.eventUrl(eventId)}/layout/tables/${encodeURIComponent(tableId)}`;
  }
}
