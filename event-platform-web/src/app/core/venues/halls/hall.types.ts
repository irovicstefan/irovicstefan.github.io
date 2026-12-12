import { Observable } from 'rxjs';

// Halls and their schemes on a grid (plan 8.5). Contract of /api/venues/{id}/halls and
// /api/admin/venues/{id}/halls. Positions and sizes are grid cells from column 0, row 0.
export type HallTableType = 'roundTable' | 'squareTable' | 'longTable';
// Landmarks have no seats: a buffet is a landmark, not a table; `other` is named by its label.
export type HallLandmarkType = 'entrance' | 'stage' | 'bar' | 'danceFloor' | 'pillar' | 'buffet' | 'other';
export type HallItemType = HallTableType | HallLandmarkType;

export interface HallLayoutItem {
  // Missing for an item that was never saved.
  readonly id: string | null;
  readonly type: HallItemType;
  readonly label: string | null;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  // Tables only: the most people the venue can seat at it.
  readonly maxSeats: number | null;
  // Tables only: e.g. the couple's or the children's table.
  readonly isSpecial: boolean;
}

// A table or landmark as the scheme screens show it: a hall item, or an event's copy of one, which
// the organizer may leave unused or name for the event and seat guests at (plan 8.5). Hall items have
// none of these.
export interface HallSchemeItem extends HallLayoutItem {
  // Tables only: the organizer's name for the event; the label stays the venue's number.
  readonly name?: string | null;
  // Tables only: "we do not use it"; it stays on the scheme without seats for the event.
  readonly isUnused?: boolean;
  // Tables only: the guests seated at it and the seats they take (a baby on a lap takes none).
  readonly guests?: number;
  readonly seats?: number;
}

// What the scheme editor and the map work on: a hall's scheme, or an event's copy of it. `id` and
// `version` tell a new scheme from the one already shown.
export interface HallScheme {
  readonly id: string;
  readonly columns: number;
  readonly rows: number;
  readonly version: number;
  readonly items: readonly HallSchemeItem[];
  readonly itemLimit: number;
}

export interface HallSummary {
  readonly id: string;
  readonly name: string;
  readonly level: string | null;
  readonly isStepFree: boolean;
  readonly columns: number;
  readonly rows: number;
  readonly tableCount: number;
  readonly seatCapacity: number;
}

export interface HallDetail {
  readonly id: string;
  readonly venueId: string;
  readonly name: string;
  readonly level: string | null;
  readonly isStepFree: boolean;
  readonly notes: string | null;
  readonly columns: number;
  readonly rows: number;
  // Sent back with the next scheme save; an older version is refused (HALL_CHANGED).
  readonly version: number;
  readonly items: readonly HallLayoutItem[];
  readonly itemLimit: number;
}

export interface HallDetailsRequest {
  readonly name: string;
  readonly level: string;
  readonly isStepFree: boolean;
  readonly notes: string;
}

export interface CreateHallRequest extends HallDetailsRequest {
  readonly columns: number;
  readonly rows: number;
}

export interface HallLayoutRequest {
  readonly version: number;
  readonly columns: number;
  readonly rows: number;
  readonly items: readonly HallLayoutItem[];
}

// The halls of one venue through the venue portal or the admin portal; the shared hall screens work
// with either.
export interface HallsClient {
  list(): Observable<readonly HallSummary[]>;
  create(request: CreateHallRequest): Observable<HallDetail>;
  get(hallId: string): Observable<HallDetail>;
  updateDetails(hallId: string, request: HallDetailsRequest): Observable<HallDetail>;
  saveLayout(hallId: string, request: HallLayoutRequest): Observable<HallDetail>;
  delete(hallId: string): Observable<void>;
}
