import { EventLayoutDetail, EventLayoutEntry, EventLayouts, tableLabelIn } from '../../../core/events/layout/event-layout.types';
import { isHallTable } from '../../../core/venues/halls/hall-rules';
import { Guest } from './guest.types';

// Seating guests at tables (plan 8.5, P1-11), worked out from the guest list the event's team already
// has, so the numbers follow every change at once. The API counts the same for the venue
// (EventLayoutEntry `guests` and `seats`): every guest at a table is coming, and a guest who needs no
// seat (a baby on a lap) takes none.

export interface TableOccupancy {
  readonly guests: number;
  readonly seats: number;
}

const empty: TableOccupancy = { guests: 0, seats: 0 };

// A table of one of the event's halls, as guests are seated at it.
export interface SeatTable {
  readonly table: EventLayoutEntry;
  readonly hallName: string;
  // The table's label where tables of several halls meet ("Terasa · 1"), without its name for the event.
  readonly label: string;
}

// The table as people know it: its label (with its hall when the event has several) and its name for
// the event.
export function seatName(seat: SeatTable, translate: (key: string, params: Record<string, unknown>) => string): string {
  return seat.table.name ? translate('halls.namedTable', { label: seat.label, name: seat.table.name }) : seat.label;
}

export function occupancyOf(guests: readonly Guest[]): ReadonlyMap<string, TableOccupancy> {
  const occupancy = new Map<string, TableOccupancy>();
  for (const { tableId, needsSeat } of guests) {
    if (!tableId) continue;
    const { guests: count, seats } = occupancy.get(tableId) ?? empty;
    occupancy.set(tableId, { guests: count + 1, seats: seats + (needsSeat ? 1 : 0) });
  }
  return occupancy;
}

export function occupancyAt(occupancy: ReadonlyMap<string, TableOccupancy>, tableId: string): TableOccupancy {
  return occupancy.get(tableId) ?? empty;
}

// The layout with the seats taken at each table as the guest list has them.
export function withOccupancy(layout: EventLayoutDetail, occupancy: ReadonlyMap<string, TableOccupancy>): EventLayoutDetail {
  return {
    ...layout,
    items: layout.items.map((item) => (isHallTable(item.type) ? { ...item, ...occupancyAt(occupancy, item.id) } : item)),
  };
}

// Every table of the event by id, hall by hall in the API's order and by number within a hall; with
// several halls a table's label names its hall, since labels repeat across halls.
export function seatTablesOf(layouts: EventLayouts | undefined): ReadonlyMap<string, SeatTable> {
  const all = layouts?.layouts ?? [];
  const severalHalls = all.length > 1;
  return new Map(
    all.flatMap(({ hall, items }) =>
      items
        .filter(({ type }) => isHallTable(type))
        .sort((a, b) => (a.label ?? '').localeCompare(b.label ?? '', undefined, { numeric: true }))
        .map((table) => [table.id, { table, hallName: hall.name, label: tableLabelIn(severalHalls ? hall.name : null, table.label) }]),
    ),
  );
}
