import { Component, ElementRef, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { describeHallItem, isHallTable, isOverSeated, tableStats } from '../hall-rules';
import { HallSchemeItem } from '../hall.types';
import { HallItemComponent } from '../hall-item/hall-item.component';

// The scheme for reading: a CSS grid of the hall's cells with its tables and landmarks. It needs no
// editor library, so it is cheap anywhere (venue coordinators, phones, the event portal, later the
// guest page). Cells never get smaller than --ep-hall-cell-min, so on a phone the map scrolls sideways
// and stays readable. The table list next to it carries the details for screen readers.
//
// `selectable`: saved tables are buttons that pick a table (`pick`) by click, Enter or Space, and the
// picked one (`selectedId`) is marked; the parent shows its details and actions, and `focusTable()`
// brings a table picked elsewhere (a list) into view. A click on an empty part of the map (or on a
// landmark) and Escape anywhere in the map ask to clear the selection (`clear`), as in the hall editor;
// the focus stays where it was. `legend` explains the marks the map uses (plan 8.5),
// drawn with the same items: a special table and, in an event's copy, an unused one and one with more
// guests than seats.
const legendSample = { id: null, label: null, x: 0, y: 0, width: 1, height: 1, maxSeats: null } as const;
const legendEntries: readonly {
  readonly sample: HallSchemeItem;
  readonly labelKey: string;
  readonly shows: (table: HallSchemeItem) => boolean;
}[] = [
  { sample: { ...legendSample, type: 'squareTable', isSpecial: true }, labelKey: 'halls.specialTable', shows: (table) => table.isSpecial },
  {
    sample: { ...legendSample, type: 'roundTable', isSpecial: false, isUnused: true },
    labelKey: 'halls.legendUnused',
    shows: (table) => !!table.isUnused,
  },
  {
    sample: { ...legendSample, type: 'roundTable', isSpecial: false, maxSeats: 1, seats: 2 },
    labelKey: 'halls.legendOver',
    shows: isOverSeated,
  },
];

@Component({
  selector: 'app-hall-map',
  imports: [HallItemComponent, TranslocoDirective],
  templateUrl: './hall-map.component.html',
  styleUrl: './hall-map.component.scss',
})
export class HallMapComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly transloco = inject(TranslocoService);

  readonly columns = input.required<number>();
  readonly rows = input.required<number>();
  readonly items = input.required<readonly HallSchemeItem[]>();
  // The seats on every table, as in the editor.
  readonly showSeats = input(false, { transform: booleanAttribute });
  readonly selectable = input(false, { transform: booleanAttribute });
  readonly selectedId = input<string | null>(null);
  readonly legend = input(false, { transform: booleanAttribute });
  readonly pick = output<HallSchemeItem>();
  readonly clear = output<void>();

  protected readonly stats = computed(() => tableStats(this.items()));
  // Only the marks the map shows.
  protected readonly legendEntries = computed(() => {
    if (!this.legend()) return [];
    const tables = this.items().filter(({ type }) => isHallTable(type));
    return legendEntries.filter(({ shows }) => tables.some(shows));
  });

  // Focuses a picked table, which scrolls it into view (also sideways on a phone).
  focusTable(id: string): void {
    this.host.nativeElement.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)?.focus();
  }

  protected canPick(item: HallSchemeItem): boolean {
    return this.selectable() && !!item.id && isHallTable(item.type);
  }

  protected describe(item: HallSchemeItem): string {
    return describeHallItem(item, (key, params) => this.transloco.translate(key, params));
  }

  // Clicks on a table pick it instead.
  protected onMapClick(event: MouseEvent): void {
    if (this.selectedId() !== null && !(event.target as Element).closest('.hall-map-pick')) {
      this.clear.emit();
    }
  }

  protected onMapEscape(event: Event): void {
    if (this.selectable() && this.selectedId() !== null) {
      event.preventDefault();
      this.clear.emit();
    }
  }

  protected onKeydown(event: KeyboardEvent, item: HallSchemeItem): void {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    // Space would scroll the page.
    event.preventDefault();
    this.pick.emit(item);
  }
}
