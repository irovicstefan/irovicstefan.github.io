import { Observable } from 'rxjs';
import { HallLayoutRequest, HallScheme, HallSchemeItem, HallSummary } from '../../venues/halls/hall.types';

// The event's own copy of a hall scheme (plan 8.5 "Raspored događaja"). Contract of
// /api/venues/{id}/events/{id}/layout, /api/admin/events/{id}/layout and /api/events/{id}/layout.

// A table or landmark of the copy; its id stays the same across saves and new copies of the same hall.
export interface EventLayoutEntry extends HallSchemeItem {
  readonly id: string;
  readonly name: string | null;
  readonly isUnused: boolean;
}

// The hall the copy was taken from. `hasNewerScheme`: the hall's scheme was saved after the copy, so the
// venue may take it again; never true for a deleted hall, which keeps naming the copy.
export interface EventLayoutHall {
  readonly id: string;
  readonly name: string;
  readonly level: string | null;
  readonly isStepFree: boolean;
  readonly hasNewerScheme: boolean;
}

export interface EventLayoutDetail {
  readonly eventId: string;
  readonly hall: EventLayoutHall;
  readonly columns: number;
  readonly rows: number;
  // Sent back with the next scheme save or new copy; an older one is refused (EVENT_LAYOUT_CHANGED).
  readonly version: number;
  readonly items: readonly EventLayoutEntry[];
  readonly itemLimit: number;
}

// Same limit as the API (EventLayoutItem.MaxNameLength).
export const eventTableNameMaxLength = 60;

// The hall of an event in the event lists; tables and seats count only the tables in use.
export interface EventLayoutSummary {
  readonly hallId: string;
  readonly hallName: string;
  readonly tableCount: number;
  readonly seatCapacity: number;
}

// The copy as the scheme editor and the map work on it.
export function eventScheme(layout: EventLayoutDetail): HallScheme {
  return { ...layout, id: layout.eventId };
}

// The layout of one event through the venue portal or the admin portal; the shared screens work with
// either. Reading needs the venue team; the rest is for venue owners and the admin.
export interface EventLayoutClient {
  // 404 while the venue has not chosen the hall.
  get(): Observable<EventLayoutDetail>;
  // The halls of the event's venue, to choose from.
  halls(): Observable<readonly HallSummary[]>;
  // Copies a hall's scheme: the first choice (`version` null), another hall, or the same hall again.
  copyHall(hallId: string, version: number | null): Observable<EventLayoutDetail>;
  saveLayout(request: HallLayoutRequest): Observable<EventLayoutDetail>;
  setTableUnused(tableId: string, isUnused: boolean): Observable<EventLayoutDetail>;
}
