import { HttpClient, HttpContext } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { APP_CONFIG } from '../../../core/config/app-config';
import { REQUIRES_SESSION } from '../../../core/auth/session-expired.interceptor';
import { VenueRole } from '../../../core/workspaces/workspace.types';
import { Team, TeamInvitationLink } from '../../../shared/ui/team-table/team.types';
import { HallDetail, HallSummary, HallsClient } from '../../../core/venues/halls/hall.types';
import { VenueProfile, VenueProfileRequest } from '../../../core/venues/venue-profile';
import { EventDraftRequest, OwnerInvitationLink, VenueEvent, VenueSummary } from './venues.types';

@Service()
export class VenuesApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(APP_CONFIG).apiUrl}/venues`;
  private readonly options = { context: new HttpContext().set(REQUIRES_SESSION, true) };

  get(venueId: string) {
    return this.http.get<VenueSummary>(this.venueUrl(venueId), this.options);
  }

  getProfile(venueId: string) {
    return this.http.get<VenueProfile>(`${this.venueUrl(venueId)}/profile`, this.options);
  }

  // Owners only.
  updateProfile(venueId: string, request: VenueProfileRequest) {
    return this.http.put<VenueProfile>(`${this.venueUrl(venueId)}/profile`, request, this.options);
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

  // Emails the organizer and replaces the pending invitation (also to send it again); the token is returned only here.
  issueOwnerInvitation(venueId: string, eventId: string, email: string) {
    return this.http.post<OwnerInvitationLink>(`${this.eventUrl(venueId, eventId)}/owner-invitation`, { email }, this.options);
  }

  revokeOwnerInvitation(venueId: string, eventId: string) {
    return this.http.delete<VenueEvent>(`${this.eventUrl(venueId, eventId)}/owner-invitation`, this.options);
  }

  // The venue team (VEN-12), owners only. Each change answers with the updated team.
  getTeam(venueId: string) {
    return this.http.get<Team<VenueRole>>(`${this.venueUrl(venueId)}/team`, this.options);
  }

  // Emails the invitation; one pending to the same address is replaced (also to send it again).
  invite(venueId: string, email: string, role: VenueRole) {
    return this.http.post<TeamInvitationLink<VenueRole>>(`${this.venueUrl(venueId)}/invitations`, { email, role }, this.options);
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

  // The venue's halls and schemes (VEN-04): the team reads them, owners change them.
  halls(venueId: string): HallsClient {
    const url = `${this.venueUrl(venueId)}/halls`;
    const hallUrl = (hallId: string) => `${url}/${encodeURIComponent(hallId)}`;
    return {
      list: () => this.http.get<readonly HallSummary[]>(url, this.options),
      create: (request) => this.http.post<HallDetail>(url, request, this.options),
      get: (hallId) => this.http.get<HallDetail>(hallUrl(hallId), this.options),
      updateDetails: (hallId, request) => this.http.put<HallDetail>(hallUrl(hallId), request, this.options),
      saveLayout: (hallId, request) => this.http.put<HallDetail>(`${hallUrl(hallId)}/layout`, request, this.options),
      delete: (hallId) => this.http.delete<void>(hallUrl(hallId), this.options),
    };
  }

  private venueUrl(venueId: string): string {
    return `${this.url}/${encodeURIComponent(venueId)}`;
  }

  private eventUrl(venueId: string, eventId: string): string {
    return `${this.venueUrl(venueId)}/events/${encodeURIComponent(eventId)}`;
  }
}
