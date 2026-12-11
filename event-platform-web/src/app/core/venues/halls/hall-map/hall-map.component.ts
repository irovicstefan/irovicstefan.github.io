import { Component, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { describeHallItem, isHallTable, tableStats } from '../hall-rules';
import { HallSchemeItem } from '../hall.types';
import { HallItemComponent } from '../hall-item/hall-item.component';

// The scheme for reading: a CSS grid of the hall's cells with its tables and landmarks. It needs no
// editor library, so it is cheap anywhere (venue coordinators, phones, the event portal, later the
// guest page). Cells never get smaller than --ep-hall-cell-min, so on a phone the map scrolls sideways
// and stays readable. The table list next to it carries the details for screen readers.
//
// `selectable`: saved tables are buttons that pick a table (`pick`) by click, Enter or Space, and the
// picked one (`selectedId`) is marked; the parent shows its details and actions.
@Component({
  selector: 'app-hall-map',
  imports: [HallItemComponent, TranslocoDirective],
  templateUrl: './hall-map.component.html',
  styleUrl: './hall-map.component.scss',
})
export class HallMapComponent {
  private readonly transloco = inject(TranslocoService);

  readonly columns = input.required<number>();
  readonly rows = input.required<number>();
  readonly items = input.required<readonly HallSchemeItem[]>();
  // The seats on every table, as in the editor.
  readonly showSeats = input(false, { transform: booleanAttribute });
  readonly selectable = input(false, { transform: booleanAttribute });
  readonly selectedId = input<string | null>(null);
  readonly pick = output<HallSchemeItem>();

  protected readonly stats = computed(() => tableStats(this.items()));

  protected canPick(item: HallSchemeItem): boolean {
    return this.selectable() && !!item.id && isHallTable(item.type);
  }

  protected describe(item: HallSchemeItem): string {
    return describeHallItem(item, (key, params) => this.transloco.translate(key, params));
  }

  protected onKeydown(event: KeyboardEvent, item: HallSchemeItem): void {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    // Space would scroll the page.
    event.preventDefault();
    this.pick.emit(item);
  }
}
