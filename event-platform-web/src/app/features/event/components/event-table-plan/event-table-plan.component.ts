import { Component, booleanAttribute, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTableModule } from '@angular/material/table';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { EventLayoutDetail, EventLayoutEntry, tableLabelIn } from '../../../../core/events/layout/event-layout.types';
import { HallMapComponent } from '../../../../core/venues/halls/hall-map/hall-map.component';
import { readShowSeats, writeShowSeats } from '../../../../core/venues/halls/hall-preferences';
import { describeHallItem, hallItemIcons, isHallTable, tableStats } from '../../../../core/venues/halls/hall-rules';
import { HallItemType, HallSchemeItem } from '../../../../core/venues/halls/hall.types';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';
import { Guest } from '../../data-access/guest.types';

// Meals the kitchen prepares apart (plan 8.5 "broj posebnih obroka po stolu").
const specialMeals = new Set(['vegetarian', 'vegan', 'children', 'other']);

// The organizer's view of the tables of one hall of the event (plan 8.5 "Rad organizatora"): the hall's
// map, where a table is picked by click or keyboard, the picked table with its actions and its guests,
// and every table in a list (behind "Show the list", as in the hall editor) with the same actions in a
// menu. With several halls (`hallInNames`) tables are named with their hall ("Terasa · 1"), since labels
// repeat across halls. The layout comes with the seats its guests take (`guests`, the whole list), so the
// map and the list show "taken/most" and mark a table with more guests than seats.
//
// Owners and editors (`canEdit`) name a table for the event (`rename`), mark it as not used or used again
// (`toggleUse`; not while guests sit there) and, with the guest list loaded (`canSeat`), seat unseated
// guests at it (`addGuests`) and move a guest or take them off it (`seatGuest`); the page saves and passes the changed layout and list back. The venue
// places the tables and sets their seats, so nothing here moves them. Lean on purpose: the read-only map
// needs no editor library. Texts: scopes "eventPortal" and "halls".
@Component({
  selector: 'app-event-table-plan',
  imports: [
    HallMapComponent,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatSlideToggleModule,
    MatTableModule,
    StatusBadgeComponent,
    TranslocoDirective,
  ],
  templateUrl: './event-table-plan.component.html',
  styleUrl: './event-table-plan.component.scss',
})
export class EventTablePlanComponent {
  private readonly transloco = inject(TranslocoService);

  readonly layout = input.required<EventLayoutDetail>();
  readonly canEdit = input(false, { transform: booleanAttribute });
  readonly hallInNames = input(false, { transform: booleanAttribute });
  // A change is being saved: the actions wait.
  readonly busy = input(false, { transform: booleanAttribute });
  // Seating guests needs the guest list loaded as well.
  readonly canSeat = input(false, { transform: booleanAttribute });
  // The event's whole guest list, for the guests of the picked table.
  readonly guests = input<readonly Guest[]>([]);
  readonly rename = output<EventLayoutEntry>();
  readonly toggleUse = output<EventLayoutEntry>();
  readonly addGuests = output<EventLayoutEntry>();
  readonly seatGuest = output<Guest>();

  protected readonly showSeats = signal(readShowSeats());
  // Kept across a changed layout; a table that is gone leaves nothing selected.
  protected readonly selectedId = signal<string | null>(null);

  // By number, as in the hall.
  protected readonly tables = computed(() =>
    this.layout()
      .items.filter(({ type }) => isHallTable(type))
      .sort((a, b) => (a.label ?? '').localeCompare(b.label ?? '', undefined, { numeric: true })),
  );
  protected readonly selected = computed(() => this.tables().find(({ id }) => id === this.selectedId()) ?? null);
  // In the list's order (by name).
  protected readonly seatedHere = computed(() => {
    const id = this.selectedId();
    return id ? this.guests().filter(({ tableId }) => tableId === id) : [];
  });
  protected readonly specialMealsHere = computed(
    () => this.seatedHere().filter(({ needsMeal, meal }) => needsMeal && specialMeals.has(meal)).length,
  );
  protected readonly guestColumns = computed(() => (this.canSeat() ? ['name', 'meal', 'actions'] : ['name', 'meal']));
  protected readonly stats = computed(() => tableStats(this.layout().items));
  protected readonly headingId = computed(() => `event-table-plan-${this.layout().id}`);
  protected readonly listId = computed(() => `event-table-plan-list-${this.layout().id}`);
  // The list repeats the map as text, with the same actions in a menu: closed by default, so several
  // halls stay short, and opened for details, phones and screen readers. Kept across a changed layout.
  protected readonly listOpen = signal(false);
  protected readonly columnsShown = computed(() => (this.canEdit() ? ['table', 'seats', 'actions'] : ['table', 'seats']));

  protected iconOf(type: HallItemType): string {
    return hallItemIcons[type];
  }

  private readonly map = viewChild(HallMapComponent);

  protected select(item: HallSchemeItem): void {
    this.selectedId.set(item.id);
  }

  // A table picked in the list: the focus moves to it on the map, so the map scrolls to it and the
  // selection bar right under the map shows it.
  protected showOnMap(table: EventLayoutEntry): void {
    this.select(table);
    this.map()?.focusTable(table.id);
  }

  protected clearSelection(): void {
    this.selectedId.set(null);
  }

  // From the selection bar (× or Escape): the bar disappears with the selection, so the focus goes
  // back to the table on the map instead of being lost.
  protected clearFromBar(table: EventLayoutEntry): void {
    this.clearSelection();
    this.map()?.focusTable(table.id);
  }

  protected setShowSeats(show: boolean): void {
    this.showSeats.set(show);
    writeShowSeats(show);
  }

  // What the selection shows; the map's buttons also name the place.
  protected describe(table: EventLayoutEntry): string {
    const text = describeHallItem(table, (key, params) => this.transloco.translate(key, params), { withPlace: false });
    return this.hallInNames() ? `${this.layout().hall.name} · ${text}` : text;
  }

  protected labelOf(table: EventLayoutEntry): string {
    return tableLabelIn(this.hallInNames() ? this.layout().hall.name : null, table.label);
  }

  protected onRename(table: EventLayoutEntry): void {
    if (!this.busy()) this.rename.emit(table);
  }

  // Seated guests keep a table in use; the venue's and the API's rule as well.
  protected keepsInUse(table: EventLayoutEntry): boolean {
    return !table.isUnused && table.guests > 0;
  }

  protected onToggleUse(table: EventLayoutEntry): void {
    if (!this.busy() && !this.keepsInUse(table)) this.toggleUse.emit(table);
  }

  protected onAddGuests(table: EventLayoutEntry): void {
    if (!this.busy() && !table.isUnused) this.addGuests.emit(table);
  }

  protected onSeatGuest(guest: Guest): void {
    if (!this.busy()) this.seatGuest.emit(guest);
  }
}
