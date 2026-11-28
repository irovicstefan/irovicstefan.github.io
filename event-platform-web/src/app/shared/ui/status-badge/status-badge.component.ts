import { booleanAttribute, Component, input } from '@angular/core';

export type StatusBadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'error';

// Compact status label, e.g. <app-status-badge tone="success" dot>Confirmed</app-status-badge>.
// The projected text carries the meaning; tone and dot only reinforce it, so status is never
// communicated by color alone.
@Component({
  selector: 'app-status-badge',
  host: {
    '[attr.data-tone]': 'tone()',
  },
  templateUrl: './status-badge.component.html',
  styleUrl: './status-badge.component.scss',
})
export class StatusBadgeComponent {
  readonly tone = input<StatusBadgeTone>('neutral');
  readonly dot = input(false, { transform: booleanAttribute });
}
