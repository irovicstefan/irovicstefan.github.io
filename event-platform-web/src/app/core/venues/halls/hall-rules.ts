import { HallItemType, HallLandmarkType, HallLayoutItem, HallSchemeItem, HallTableType } from './hall.types';

// Same limits and rules as the API (Hall, HallItem, HallLayoutRules).
export const hallLimits = {
  name: 120,
  level: 60,
  notes: 500,
  label: 40,
  minGrid: 4,
  maxGrid: 48,
  maxSeats: 40,
  maxTableSize: 8,
  defaultColumns: 20,
  defaultRows: 14,
} as const;

export const hallTableTypes: readonly HallTableType[] = ['roundTable', 'squareTable', 'longTable'];
export const hallLandmarkTypes: readonly HallLandmarkType[] = ['entrance', 'stage', 'bar', 'buffet', 'danceFloor', 'pillar', 'other'];

// Small landmarks are drawn as an icon only; their name is in a tooltip (and in the item list).
export const hallIconOnlyTypes: readonly HallItemType[] = ['pillar'];

export const hallItemIcons: Record<HallItemType, string> = {
  roundTable: 'circle',
  squareTable: 'square',
  longTable: 'rectangle',
  entrance: 'door_front',
  stage: 'celebration',
  bar: 'local_bar',
  danceFloor: 'music_note',
  pillar: 'view_column',
  buffet: 'room_service',
  other: 'category',
};

// The size a new item gets.
export const hallDefaultSizes: Record<HallItemType, { readonly width: number; readonly height: number }> = {
  roundTable: { width: 2, height: 2 },
  squareTable: { width: 2, height: 2 },
  longTable: { width: 4, height: 1 },
  entrance: { width: 2, height: 1 },
  stage: { width: 4, height: 2 },
  bar: { width: 3, height: 1 },
  danceFloor: { width: 4, height: 3 },
  pillar: { width: 1, height: 1 },
  buffet: { width: 4, height: 1 },
  other: { width: 2, height: 1 },
};

export function isHallTable(type: HallItemType): type is HallTableType {
  return (hallTableTypes as readonly string[]).includes(type);
}

// A table is found by its label; "other" means nothing without one (HallItemTypes.RequiresLabel).
export function requiresHallLabel(type: HallItemType): boolean {
  return isHallTable(type) || type === 'other';
}

// Round and square tables keep both sides equal.
export function keepsSquare(type: HallItemType): boolean {
  return type === 'roundTable' || type === 'squareTable';
}

export interface HallCell {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export function overlaps(a: HallCell, b: HallCell): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

export function fitsGrid(cell: HallCell, columns: number, rows: number): boolean {
  return cell.x >= 0 && cell.y >= 0 && cell.x + cell.width <= columns && cell.y + cell.height <= rows;
}

// Free when inside the grid and not on another item (`others` leaves out the item being placed).
export function isFree(cell: HallCell, others: readonly HallCell[], columns: number, rows: number): boolean {
  return fitsGrid(cell, columns, rows) && others.every((other) => !overlaps(cell, other));
}

// The first free position for a size, row by row from the top left; null when the grid is full.
export function firstFree(
  size: { readonly width: number; readonly height: number },
  others: readonly HallCell[],
  columns: number,
  rows: number,
): { readonly x: number; readonly y: number } | null {
  for (let y = 0; y + size.height <= rows; y++) {
    for (let x = 0; x + size.width <= columns; x++) {
      if (isFree({ x, y, ...size }, others, columns, rows)) return { x, y };
    }
  }
  return null;
}

// The smallest grid that still holds every item.
export function minimumGrid(items: readonly HallCell[]): { readonly columns: number; readonly rows: number } {
  return {
    columns: Math.max(hallLimits.minGrid, ...items.map(({ x, width }) => x + width)),
    rows: Math.max(hallLimits.minGrid, ...items.map(({ y, height }) => y + height)),
  };
}

// The next free table number, after the highest numeric table label.
export function nextTableNumber(items: readonly HallLayoutItem[]): number {
  const numbers = items.filter(({ type }) => isHallTable(type)).map(({ label }) => Number.parseInt(label ?? '', 10));
  return Math.max(0, ...numbers.filter((value) => Number.isFinite(value))) + 1;
}

// Tables in use and their most seats; an unused table of an event does not count.
export function tableStats(items: readonly HallSchemeItem[]): { readonly tables: number; readonly seats: number } {
  const tables = items.filter(({ type, isUnused }) => isHallTable(type) && !isUnused);
  return { tables: tables.length, seats: tables.reduce((sum, { maxSeats }) => sum + (maxSeats ?? 0), 0) };
}

// How an item is read out (accessible names, the selection), with the "halls" texts: label or kind,
// the event's name of a table, kind and seats of a table, its place, "special table" and "not used".
// The place (column and row) is for moving items and finding them by ear; `withPlace: false` leaves it
// out where people only look at a table (the organizer's selection).
// An event's table with more guests than seats: allowed, but shown as a warning (plan 8.5).
export function isOverSeated(item: HallSchemeItem): boolean {
  return isHallTable(item.type) && (item.seats ?? 0) > (item.maxSeats ?? 0);
}

export function describeHallItem(
  item: HallSchemeItem,
  t: (key: string, params?: Record<string, unknown>) => string,
  { withPlace = true } = {},
): string {
  const label = item.label || t(`halls.types.${item.type}`);
  const name = item.name ? t('halls.namedTable', { label, name: item.name }) : label;
  const place = withPlace ? t('halls.place', { column: item.x + 1, row: item.y + 1 }) : null;
  if (!isHallTable(item.type)) return [name, place].filter(Boolean).join(', ');

  const type = t(`halls.types.${item.type}`);
  const table =
    item.seats === undefined
      ? t('halls.describeTable', { name, type, seats: item.maxSeats })
      : t('halls.describeSeated', { name, type, taken: item.seats, seats: item.maxSeats });
  const states = [
    item.isSpecial ? t('halls.specialTable') : null,
    item.isUnused ? t('halls.unused') : null,
    isOverSeated(item) ? t('halls.overSeated') : null,
  ];
  return [table, place, ...states].filter(Boolean).join(', ');
}
