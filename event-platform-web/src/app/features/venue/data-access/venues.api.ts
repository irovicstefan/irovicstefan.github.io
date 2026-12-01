import { HttpClient, HttpContext } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { APP_CONFIG } from '../../../core/config/app-config';
import { REQUIRES_SESSION } from '../../../core/auth/session-expired.interceptor';
import { VenueRole } from '../../../core/workspaces/workspace.types';
import { Team, TeamInvitationLink } from '../../../shared/ui/team-table/team.types';
import { EventDraftRequest, OwnerInvitationLink, VenueEvent, VenueSummary } from './venues.types';

@Service()
export class VenuesApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(APP_CONFIG).apiUrl}/venues`;
  private readonly options = { context: new HttpContext().set(REQUIRES_SESSION, true) };

  get(venueId: string) {
    return this.http.get<VenueSummary>(this.venueUrl(venueId), this.options);
  }

  listEvents(venueId: string) {
    return this.http.get<readonly VenueEvent[]>(`${this.venueUrl(venueId)}/events`, this.options);
  }

  createEvent(venueId: string, request: EventDraftRequest) {
    return this.http.post<VenueEvent>(`${this.venueUrl(venueId)}/events`, request, this.options);
  }

  getEvent(venueId: string, eventId: string) {
    return this.http.get<VenueEvent>(this.eventUrl(venueId, eventId), this.options);
  }

  // Only while no organizer owns the event (EVENT_HAS_OWNER).
  updateEvent(venueId: string, eventId: string, request: EventDraftRequest) {
    return this.http.put<VenueEvent>(this.eventUrl(venueId, eventId), request, this.options);
  }

  // Soft delete, also of an event the organizer already owns.
  deleteEvent(venueId: string, eventId: string) {
    return this.http.delete<void>(this.eventUrl(venueId, eventId), this.options);
  }

  // Replaces the pending link; the token is returned only here.
  issueOwnerInvitation(venueId: string, eventId: string) {
    return this.http.post<OwnerInvitationLink>(`${this.eventUrl(venueId, eventId)}/owner-invitation`, null, this.options);
  }

  revokeOwnerInvitation(venueId: string, eventId: string) {
    return this.http.delete<VenueEvent>(`${this.eventUrl(venueId, eventId)}/owner-invitation`, this.options);
  }

  // The venue team (VEN-12), owners only. Each change answers with the updated team.
  getTeam(venueId: string) {
    return this.http.get<Team<VenueRole>>(`${this.venueUrl(venueId)}/team`, this.options);
  }

  invite(venueId: string, role: VenueRole) {
    return this.http.post<TeamInvitationLink<VenueRole>>(`${this.venueUrl(venueId)}/invitations`, { role }, this.options);
  }

  revokeInvitation(venueId: string, invitationId: string) {
    return this.http.delete<Team<VenueRole>>(`${this.venueUrl(venueId)}/invitations/${encodeURIComponent(invitationId)}`, this.options);
  }

  setMemberRole(venueId: string, userId: string, role: VenueRole) {
    return this.http.put<Team<VenueRole>>(`${this.venueUrl(venueId)}/members/${encodeURIComponent(userId)}`, { role }, this.options);
  }

  removeMember(venueId: string, userId: string) {
    return this.http.delete<Team<VenueRole>>(`${this.venueUrl(venueId)}/members/${encodeURIComponent(userId)}`, this.options);
  }

  private venueUrl(venueId: string): string {
    return `${this.url}/${encodeURIComponent(venueId)}`;
  }

  private eventUrl(venueId: string, eventId: string): string {
    return `${this.venueUrl(venueId)}/events/${encodeURIComponent(eventId)}`;
  }
}
