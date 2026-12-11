import { Component, booleanAttribute, computed, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { tableStats } from '../hall-rules';
import { HallLayoutItem } from '../hall.types';
import { HallItemComponent } from '../hall-item/hall-item.component';

// The scheme for reading: a CSS grid of the hall's cells with its tables and landmarks. It needs no
// editor library, so it is cheap anywhere (venue coordinators, phones, later the event portal and the
// guest page). Cells never get smaller than --ep-hall-cell-min, so on a phone the map scrolls sideways
// and stays readable. The table list next to it carries the details for screen readers.
@Component({
  selector: 'app-hall-map',
  imports: [HallItemComponent, TranslocoDirective],
  templateUrl: './hall-map.component.html',
  styleUrl: './hall-map.component.scss',
})
export class HallMapComponent {
  readonly columns = input.required<number>();
  readonly rows = input.required<number>();
  readonly items = input.required<readonly HallLayoutItem[]>();
  // The seats on every table, as in the editor.
  readonly showSeats = input(false, { transform: booleanAttribute });

  protected readonly stats = computed(() => tableStats(this.items()));
}
