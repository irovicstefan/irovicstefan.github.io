import { Component, booleanAttribute, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslocoDirective } from '@jsverse/transloco';
import { hallIconOnlyTypes, hallItemIcons, isHallTable, isOverSeated } from '../hall-rules';
import { HallSchemeItem } from '../hall.types';

// One table or landmark as drawn on the scheme, in the editor and in the read-only map alike. It
// fills its grid area; round tables are circles, landmarks are muted with an icon. A table shows its
// label, and its seats only when asked (`showSeats`), so the scheme stays easy to scan. A pillar is only
// an icon, named in a tooltip; the editor's aria-label and the item list name it for keyboard users.
// In an event's copy, an unused table is faded and a table's name for the event is in its tooltip; with
// seated guests the seats read "taken/most", and a table with more guests than seats is marked and always
// shows them, so the warning is never only a color.
@Component({
  selector: 'app-hall-item',
  imports: [MatIconModule, MatTooltipModule, TranslocoDirective],
  templateUrl: './hall-item.component.html',
  styleUrl: './hall-item.component.scss',
  host: {
    class: 'hall-item',
    '[attr.data-type]': 'item().type',
    '[class.is-table]': 'isTable()',
    '[class.is-special]': 'item().isSpecial',
    '[class.is-unused]': '!!item().isUnused',
    '[class.is-selected]': 'selected()',
    '[class.is-over]': 'over()',
  },
})
export class HallItemComponent {
  readonly item = input.required<HallSchemeItem>();
  readonly selected = input(false, { transform: booleanAttribute });
  readonly showSeats = input(false, { transform: booleanAttribute });

  protected readonly isTable = computed(() => isHallTable(this.item().type));
  protected readonly icon = computed(() => hallItemIcons[this.item().type]);
  protected readonly iconOnly = computed(() => hallIconOnlyTypes.includes(this.item().type));
  protected readonly over = computed(() => isOverSeated(this.item()));
}
