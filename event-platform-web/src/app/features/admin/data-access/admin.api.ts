import { HttpClient, HttpContext } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { REQUIRES_SESSION } from '../../../core/auth/session-expired.interceptor';
import { APP_CONFIG } from '../../../core/config/app-config';
import { VenueRole } from '../../../core/workspaces/workspace.types';
import {
  AdminUser,
  AdminUserDetail,
  AdminVenue,
  AdminVenueDetail,
  CreateVenueRequest,
  CreatedVenue,
  VenueDetailsRequest,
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

  updateVenue(venueId: string, request: VenueDetailsRequest) {
    return this.http.put<AdminVenueDetail>(`${this.url}/venues/${venueId}`, request, this.options);
  }

  setVenueActive(venueId: string, isActive: boolean) {
    return this.http.put<AdminVenueDetail>(`${this.url}/venues/${venueId}/active`, { isActive }, this.options);
  }

  // Adds the account to the venue or changes its role.
  setVenueMember(venueId: string, userId: string, role: VenueRole) {
    return this.http.put<AdminVenueDetail>(`${this.url}/venues/${venueId}/members/${userId}`, { role }, this.options);
  }

  removeVenueMember(venueId: string, userId: string) {
    return this.http.delete<AdminVenueDetail>(`${this.url}/venues/${venueId}/members/${userId}`, this.options);
  }
}
