import { HttpClient, HttpContext } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { REQUIRES_SESSION } from '../../../core/auth/session-expired.interceptor';
import { APP_CONFIG } from '../../../core/config/app-config';
import { VenueRole } from '../../../core/workspaces/workspace.types';
import {
  AdminEvent,
  AdminUser,
  AdminUserDetail,
  AdminVenue,
  AdminVenueDetail,
  CreateEventRequest,
  EventDraftRequest,
  CreateVenueRequest,
  CreatedVenue,
  OwnerInvitationLink,
  UpdateVenueRequest,
  VenueTeamAddition,
} from './admin.types';
import { Team, TeamInviteResult } from '../../../shared/ui/team-table/team.types';
import { HallDetail, HallSummary, HallsClient } from '../../../core/venues/halls/hall.types';

// Platform administration (plan 8.1, 19.1). Every change returns the updated detail.
@Service()
export class AdminApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(APP_CONFIG).apiUrl}/admin`;
  private readonly options = { context: new HttpContext().set(REQUIRES_SESSION, true) };

  searchUsers(query: string, activeOnly = false) {
    return this.http.get<readonly AdminUser[]>(`${this.url}/users`, {
      ...this.options,
      params: query ? { query, activeOnly } : { activeOnly },
    });
  }

  getUser(userId: string) {
    return this.http.get<AdminUserDetail>(`${this.url}/users/${userId}`, this.options);
  }

  setUserActive(userId: string, isActive: boolean) {
    return this.http.put<AdminUserDetail>(`${this.url}/users/${userId}/active`, { isActive }, this.options);
  }

  setUserAdmin(userId: string, isAdmin: boolean) {
    return this.http.put<AdminUserDetail>(`${this.url}/users/${userId}/admin`, { isAdmin }, this.options);
  }

  listVenues() {
    return this.http.get<readonly AdminVenue[]>(`${this.url}/venues`, this.options);
  }

  createVenue(request: CreateVenueRequest) {
    return this.http.post<CreatedVenue>(`${this.url}/venues`, request, this.options);
  }

  getVenue(venueId: string) {
    return this.http.get<AdminVenueDetail>(`${this.url}/venues/${venueId}`, this.options);
  }

  updateVenue(venueId: string, request: UpdateVenueRequest) {
    return this.http.put<AdminVenueDetail>(`${this.url}/venues/${venueId}`, request, this.options);
  }

  setVenueActive(venueId: string, isActive: boolean) {
    return this.http.put<AdminVenueDetail>(`${this.url}/venues/${venueId}/active`, { isActive }, this.options);
  }

  // Soft delete, only for a venue without events (VENUE_HAS_EVENTS).
  deleteVenue(venueId: string) {
    return this.http.delete<void>(`${this.url}/venues/${venueId}`, this.options);
  }

  // The venue team, as in the venue portal; each change answers with the updated team.
  getVenueTeam(venueId: string) {
    return this.http.get<Team<VenueRole>>(`${this.url}/venues/${venueId}/team`, this.options);
  }

  // An existing account joins at once and is notified; any other address gets an invitation, which
  // replaces a pending one to the same address (also to send it again). Answers in the shape of the
  // shared team invite dialog.
  addToVenueTeam(venueId: string, email: string, role: VenueRole): Observable<TeamInviteResult<VenueRole>> {
    return this.http
      .post<VenueTeamAddition>(`${this.url}/venues/${venueId}/team`, { email, role }, this.options)
      .pipe(map((addition) => (addition.member === null ? addition.invitation : { member: addition.member, emailSent: addition.emailSent })));
  }

  revokeVenueInvitation(venueId: string, invitationId: string) {
    return this.http.delete<Team<VenueRole>>(`${this.url}/venues/${venueId}/invitations/${invitationId}`, this.options);
  }

  setVenueMemberRole(venueId: string, userId: string, role: VenueRole) {
    return this.http.put<Team<VenueRole>>(`${this.url}/venues/${venueId}/members/${userId}`, { role }, this.options);
  }

  removeVenueMember(venueId: string, userId: string) {
    return this.http.delete<Team<VenueRole>>(`${this.url}/venues/${venueId}/members/${userId}`, this.options);
  }

  // Halls of any venue (onboarding and support), as in the venue portal.
  venueHalls(venueId: string): HallsClient {
    const url = `${this.url}/venues/${venueId}/halls`;
    return {
      list: () => this.http.get<readonly HallSummary[]>(url, this.options),
      create: (request) => this.http.post<HallDetail>(url, request, this.options),
      get: (hallId) => this.http.get<HallDetail>(`${url}/${hallId}`, this.options),
      updateDetails: (hallId, request) => this.http.put<HallDetail>(`${url}/${hallId}`, request, this.options),
      saveLayout: (hallId, request) => this.http.put<HallDetail>(`${url}/${hallId}/layout`, request, this.options),
      delete: (hallId) => this.http.delete<void>(`${url}/${hallId}`, this.options),
    };
  }

  listEvents() {
    return this.http.get<readonly AdminEvent[]>(`${this.url}/events`, this.options);
  }

  createEvent(request: CreateEventRequest) {
    return this.http.post<AdminEvent>(`${this.url}/events`, request, this.options);
  }

  getEvent(eventId: string) {
    return this.http.get<AdminEvent>(`${this.url}/events/${eventId}`, this.options);
  }

  // Only while no organizer owns the event (EVENT_HAS_OWNER).
  updateEvent(eventId: string, request: EventDraftRequest) {
    return this.http.put<AdminEvent>(`${this.url}/events/${eventId}`, request, this.options);
  }

  // Soft delete, also of an event the organizer already owns.
  deleteEvent(eventId: string) {
    return this.http.delete<void>(`${this.url}/events/${eventId}`, this.options);
  }

  // Emails the organizer and replaces the pending invitation (also to send it again); the token is returned only here.
  issueOwnerInvitation(eventId: string, email: string) {
    return this.http.post<OwnerInvitationLink>(`${this.url}/events/${eventId}/owner-invitation`, { email }, this.options);
  }

  revokeOwnerInvitation(eventId: string) {
    return this.http.delete<AdminEvent>(`${this.url}/events/${eventId}/owner-invitation`, this.options);
  }
}
