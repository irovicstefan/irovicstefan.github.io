import { booleanAttribute, Component, input } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslocoDirective } from '@jsverse/transloco';

// Full-area loading placeholder for a collection or content region.
// For actions use the async button pattern; for small refreshes an inline spinner.
@Component({
  selector: 'app-loading-state',
  imports: [MatProgressSpinnerModule, TranslocoDirective],
  host: {
    '[attr.role]': "live() ? 'status' : null",
  },
  templateUrl: './loading-state.component.html',
  styleUrl: './loading-state.component.scss',
})
export class LoadingStateComponent {
  // Visible and announced text. Defaults to the generic "Loading…" message.
  readonly label = input<string>();
  // Announced to screen readers as a live region. Turn off only for static examples.
  readonly live = input(true, { transform: booleanAttribute });
}
