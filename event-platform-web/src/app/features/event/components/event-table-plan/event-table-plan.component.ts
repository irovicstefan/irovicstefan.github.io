import { Component, booleanAttribute, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTableModule } from '@angular/material/table';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { EventLayoutDetail, EventLayoutEntry } from '../../../../core/events/layout/event-layout.types';
import { HallMapComponent } from '../../../../core/venues/halls/hall-map/hall-map.component';
import { readShowSeats, writeShowSeats } from '../../../../core/venues/halls/hall-preferences';
import { describeHallItem, hallItemIcons, isHallTable, tableStats } from '../../../../core/venues/halls/hall-rules';
import { HallItemType, HallSchemeItem } from '../../../../core/venues/halls/hall.types';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';

// The organizer's view of the event's tables (plan 8.5 "Rad organizatora"): the hall's map, where a
// table is picked by click or keyboard, the picked table with its actions, and every table in a list
// with the same actions in a menu. Owners and editors (`canEdit`) name a table for the event
// (`rename`) and mark it as not used or used again (`toggleUse`); the page saves and passes the changed
// layout back. The venue places the tables and sets their seats, so nothing here moves them. Lean on
// purpose: the read-only map needs no editor library. Texts: scopes "eventPortal" and "halls".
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
  // A change is being saved: the actions wait.
  readonly busy = input(false, { transform: booleanAttribute });
  readonly rename = output<EventLayoutEntry>();
  readonly toggleUse = output<EventLayoutEntry>();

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
  protected readonly stats = computed(() => tableStats(this.layout().items));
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

  protected setShowSeats(show: boolean): void {
    this.showSeats.set(show);
    writeShowSeats(show);
  }

  // What the selection shows; the map's buttons also name the place.
  protected describe(table: EventLayoutEntry): string {
    return describeHallItem(table, (key, params) => this.transloco.translate(key, params), { withPlace: false });
  }

  protected onRename(table: EventLayoutEntry): void {
    if (!this.busy()) this.rename.emit(table);
  }

  protected onToggleUse(table: EventLayoutEntry): void {
    if (!this.busy()) this.toggleUse.emit(table);
  }
}
