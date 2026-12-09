import { booleanAttribute, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

export type SettingActionTone = 'default' | 'danger';

// A settings row whose control is one action (.ep-setting-field inside .ep-setting-fields): what it
// does on the left, the button on the right. A danger action is the red text button and belongs at
// the bottom of a detail page, e.g.
//   <app-setting-action tone="danger" [title]="…" [description]="…" [label]="…" [running]="…" (action)="delete()" />
// The owner asks for confirmation; the row only reports the click, never while disabled or running.
@Component({
  selector: 'app-setting-action',
  host: { class: 'ep-setting-field' },
  imports: [MatButtonModule, MatProgressSpinnerModule],
  templateUrl: './setting-action.component.html',
})
export class SettingActionComponent {
  readonly title = input.required<string>();
  readonly description = input<string>();
  // The button text; no button for a row that only informs (e.g. an admin's own account).
  readonly label = input<string>();
  readonly tone = input<SettingActionTone>('default');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly running = input(false, { transform: booleanAttribute });
  readonly action = output<void>();

  protected run(): void {
    if (!this.disabled() && !this.running()) {
      this.action.emit();
    }
  }
}
