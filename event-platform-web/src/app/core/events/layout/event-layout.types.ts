import { Observable } from 'rxjs';
import { HallLayoutRequest, HallScheme, HallSchemeItem, HallSummary } from '../../venues/halls/hall.types';

// The halls of an event (plan 8.5 "Raspored događaja"): one copy of the hall scheme per hall the venue
// gives the event. Contract of /api/venues/{id}/events/{id}/layouts, /api/admin/events/{id}/layouts
// and /api/events/{id}/layouts.

// A table or landmark of a copy; its id stays the same across saves and new copies of the same hall.
// Labels are unique within a hall only. `guests` are seated at the table and take `seats` of it (a baby
// on a lap takes none): counts, never names. A table with guests stays, in use, with at least `seats`
// seats; moving it is always allowed (TABLE_HAS_GUESTS).
export interface EventLayoutEntry extends HallSchemeItem {
  readonly id: string;
  readonly name: string | null;
  readonly isUnused: boolean;
  readonly guests: number;
  readonly seats: number;
}

// The hall a copy was taken from. `hasNewerScheme`: the hall's scheme was saved after the copy, so the
// venue may take it again; never true for a deleted hall, which keeps naming the copy.
export interface EventLayoutHall {
  readonly id: string;
  readonly name: string;
  readonly level: string | null;
  readonly isStepFree: boolean;
  readonly hasNewerScheme: boolean;
  // The venue deleted the hall; the event keeps its copy.
  readonly isDeleted: boolean;
}

// One hall of the event.
export interface EventLayoutDetail {
  readonly id: string;
  readonly hall: EventLayoutHall;
  readonly columns: number;
  readonly rows: number;
  // Sent back with the next scheme save or new copy; an older one is refused (EVENT_LAYOUT_CHANGED).
  readonly version: number;
  readonly items: readonly EventLayoutEntry[];
}

// Every hall of the event, by hall name (empty until the venue gives it one); every change answers with
// all of them. `itemLimit` is per hall.
export interface EventLayouts {
  readonly eventId: string;
  readonly layouts: readonly EventLayoutDetail[];
  readonly itemLimit: number;
}

// Same limit as the API (EventLayoutItem.MaxNameLength).
export const eventTableNameMaxLength = 60;

// A hall of an event on the venue's and admin's event pages: all its tables, those in use and the seats
// of the tables in use.
export interface EventHallSummary {
  readonly layoutId: string;
  readonly hallId: string;
  readonly hallName: string;
  readonly tableCount: number;
  readonly usedTableCount: number;
  readonly seatCapacity: number;
  // The venue deleted the hall; the event keeps its copy.
  readonly isHallDeleted: boolean;
  // Guests are seated at its tables, so it is not removed (EVENT_LAYOUT_HAS_GUESTS).
  readonly hasGuests: boolean;
}

// A table's label where tables of several halls meet (the organizer's seating page, messages): labels
// are unique within a hall only, so the hall comes first ("Terasa · 1"). Without a hall, the label.
export function tableLabelIn(hallName: string | null, label: string | null): string {
  return hallName ? `${hallName} · ${label ?? ''}` : (label ?? '');
}

// While guests are seated in a hall, its copy is not taken again, reset or removed (EVENT_LAYOUT_HAS_GUESTS).
export function layoutHasGuests(layout: EventLayoutDetail): boolean {
  return layout.items.some(({ guests }) => guests > 0);
}

// A copy as the scheme editor and the map work on it.
export function eventScheme(layout: EventLayoutDetail, itemLimit: number): HallScheme {
  return { ...layout, itemLimit };
}

// The halls of one event through the venue portal or the admin portal; the shared screens work with
// either. Reading needs the venue team; the rest is for venue owners and the admin.
export interface EventLayoutClient {
  list(): Observable<EventLayouts>;
  // The halls of the event's venue, to choose from.
  halls(): Observable<readonly HallSummary[]>;
  // A hall the event already has is refused (EVENT_LAYOUT_CHANGED).
  addHall(hallId: string): Observable<EventLayouts>;
  saveLayout(layoutId: string, request: HallLayoutRequest): Observable<EventLayouts>;
  // Copies the hall's current scheme again (its newer scheme, or a reset of the copy); `version` is the copy's.
  retake(layoutId: string, version: number): Observable<EventLayouts>;
  // Removes the hall from the event, with its tables and the event's choices.
  remove(layoutId: string): Observable<EventLayouts>;
  setTableUnused(tableId: string, isUnused: boolean): Observable<EventLayouts>;
}
