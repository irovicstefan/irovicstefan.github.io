import { HttpClient, HttpContext } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { REQUIRES_SESSION } from '../../../core/auth/session-expired.interceptor';
import { APP_CONFIG } from '../../../core/config/app-config';
import { GuestDetails, GuestList, GuestMeal, GuestStatus } from './guest.types';

// The event's guest list (plan 8.4): every member reads it, owners and editors change it. Each change
// answers with the whole list and its counts, so the page never mixes old and new numbers.
@Service()
export class GuestsApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(APP_CONFIG).apiUrl}/events`;
  private readonly options = { context: new HttpContext().set(REQUIRES_SESSION, true) };

  list(eventId: string) {
    return this.http.get<GuestList>(this.guestsUrl(eventId), this.options);
  }

  // 409 GUEST_LIMIT_REACHED when the event already has the most guests it may have.
  create(eventId: string, guest: GuestDetails) {
    return this.http.post<GuestList>(this.guestsUrl(eventId), guest, this.options);
  }

  update(eventId: string, guestId: string, guest: GuestDetails) {
    return this.http.put<GuestList>(`${this.guestsUrl(eventId)}/${encodeURIComponent(guestId)}`, guest, this.options);
  }

  delete(eventId: string, guestId: string) {
    return this.http.delete<GuestList>(`${this.guestsUrl(eventId)}/${encodeURIComponent(guestId)}`, this.options);
  }

  // Several guests at once; guests deleted meanwhile are skipped.
  setStatus(eventId: string, guestIds: readonly string[], status: GuestStatus) {
    return this.http.put<GuestList>(`${this.guestsUrl(eventId)}/status`, { guestIds, status }, this.options);
  }

  // Without a meal the menu becomes "notChosen"; an "other" note stays only for guests who keep "other".
  setMeal(eventId: string, guestIds: readonly string[], needsMeal: boolean, meal: GuestMeal) {
    return this.http.put<GuestList>(`${this.guestsUrl(eventId)}/meal`, { guestIds, needsMeal, meal }, this.options);
  }

  // Seats the guests at a table, or takes them off their table (`tableId` null); guests not coming are
  // skipped. 409 TABLE_UNUSED for a table marked unused.
  setTable(eventId: string, guestIds: readonly string[], tableId: string | null) {
    return this.http.put<GuestList>(`${this.guestsUrl(eventId)}/table`, { guestIds, tableId }, this.options);
  }

  deleteMany(eventId: string, guestIds: readonly string[]) {
    return this.http.post<GuestList>(`${this.guestsUrl(eventId)}/delete`, { guestIds }, this.options);
  }

  private guestsUrl(eventId: string): string {
    return `${this.url}/${encodeURIComponent(eventId)}/guests`;
  }
}
