import { HttpClient, HttpContext } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map, switchMap } from 'rxjs';
import { REQUIRES_SESSION } from '../../../core/auth/session-expired.interceptor';
import { APP_CONFIG } from '../../../core/config/app-config';
import { EventLayoutClient, EventLayouts } from '../../../core/events/layout/event-layout.types';
import { EventDraftRequest, OwnerInvitationLink, VenueEvent } from '../../../core/events/venue-event';
import { TeamClient } from '../../../core/teams/team-client';
import { HallDetail, HallSummary, HallsClient } from '../../../core/venues/halls/hall.types';
import { VenueRole } from '../../../core/workspaces/workspace.types';
import { Team, TeamInviteResult } from '../../../shared/ui/team-table/team.types';
import {
  AdminUser,
  AdminUserDetail,
  AdminVenue,
  AdminVenueDetail,
  CreateEventRequest,
  CreateVenueRequest,
  CreatedVenue,
  UpdateVenueRequest,
  VenueTeamAddition,
} from './admin.types';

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

  // The venue team, as in the venue portal, except that adding by email lets an existing account join
  // at once (it is notified); any other address gets an invitation, which replaces a pending one to the
  // same address (also to send it again). Each change answers with the updated team.
  venueTeam(venueId: string): TeamClient<VenueRole> {
    const url = `${this.url}/venues/${encodeURIComponent(venueId)}`;
    return {
      get: () => this.http.get<Team<VenueRole>>(`${url}/team`, this.options),
      invite: (email, role) =>
        this.http
          .post<VenueTeamAddition>(`${url}/team`, { email, role }, this.options)
          .pipe(
            map((addition): TeamInviteResult<VenueRole> =>
              addition.member === null ? addition.invitation : { member: addition.member, emailSent: addition.emailSent },
            ),
          ),
      revokeInvitation: (id) => this.http.delete<Team<VenueRole>>(`${url}/invitations/${encodeURIComponent(id)}`, this.options),
      setMemberRole: (userId, role) =>
        this.http.put<Team<VenueRole>>(`${url}/members/${encodeURIComponent(userId)}`, { role }, this.options),
      removeMember: (userId) => this.http.delete<Team<VenueRole>>(`${url}/members/${encodeURIComponent(userId)}`, this.options),
    };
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

  // The halls of any venue's event, as in the venue portal; the halls to add are those of the event's venue.
  eventLayout(eventId: string): EventLayoutClient {
    const url = `${this.url}/events/${encodeURIComponent(eventId)}`;
    const layoutUrl = (layoutId: string) => `${url}/layouts/${encodeURIComponent(layoutId)}`;
    return {
      list: () => this.http.get<EventLayouts>(`${url}/layouts`, this.options),
      halls: () => this.getEvent(eventId).pipe(switchMap((event) => this.venueHalls(event.venueId).list())),
      addHall: (hallId) => this.http.post<EventLayouts>(`${url}/layouts`, { hallId }, this.options),
      saveLayout: (layoutId, request) => this.http.put<EventLayouts>(layoutUrl(layoutId), request, this.options),
      retake: (layoutId, version) => this.http.post<EventLayouts>(`${layoutUrl(layoutId)}/retake`, { version }, this.options),
      remove: (layoutId) => this.http.delete<EventLayouts>(layoutUrl(layoutId), this.options),
      setTableUnused: (tableId, isUnused) =>
        this.http.put<EventLayouts>(`${url}/tables/${encodeURIComponent(tableId)}/unused`, { isUnused }, this.options),
    };
  }

  listEvents() {
    return this.http.get<readonly VenueEvent[]>(`${this.url}/events`, this.options);
  }

  createEvent(request: CreateEventRequest) {
    return this.http.post<VenueEvent>(`${this.url}/events`, request, this.options);
  }

  getEvent(eventId: string) {
    return this.http.get<VenueEvent>(`${this.url}/events/${eventId}`, this.options);
  }

  // The date always; the name only while no organizer owns the event (EVENT_HAS_OWNER when it changes).
  updateEvent(eventId: string, request: EventDraftRequest) {
    return this.http.put<VenueEvent>(`${this.url}/events/${eventId}`, request, this.options);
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
    return this.http.delete<VenueEvent>(`${this.url}/events/${eventId}/owner-invitation`, this.options);
  }
}
