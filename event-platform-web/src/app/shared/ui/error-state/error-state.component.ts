import { booleanAttribute, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { TranslocoDirective } from '@jsverse/transloco';

// Failure placeholder for a collection or content region. The description should say what
// went wrong and how to fix it. Project a recovery action (e.g. "Try again") as content.
@Component({
  selector: 'app-error-state',
  imports: [MatIconModule, TranslocoDirective],
  host: {
    '[attr.role]': "live() ? 'alert' : null",
  },
  templateUrl: './error-state.component.html',
  styleUrl: './error-state.component.scss',
})
export class ErrorStateComponent {
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  // Server trace ID from ApiProblemDetails, shown so users can quote it to support.
  readonly traceId = input<string | null>();
  // Announced immediately to screen readers (role="alert"). Turn off only for static examples.
  readonly live = input(true, { transform: booleanAttribute });
}
