import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, booleanAttribute, inject, input, model } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { TranslocoDirective } from '@jsverse/transloco';
import { map } from 'rxjs';

// The narrow-screen breakpoint of the global patterns (.ep-table-stack).
const narrowQuery = '(max-width: 39.99rem)';

// The status filter of a table toolbar, e.g.
//   <app-table-filter [options]="filters" labelKeyPrefix="admin.users.filters." [label]="…" [(value)]="filter" />
// Toggle buttons where there is room; a dropdown on narrow screens, where the buttons would not fit.
// A secondary filter next to the main one (e.g. the guests' category beside their status) is `compact`:
// always a dropdown, so the toolbar keeps one row of buttons.
@Component({
  selector: 'app-table-filter',
  imports: [MatButtonToggleModule, MatFormFieldModule, MatSelectModule, TranslocoDirective],
  templateUrl: './table-filter.component.html',
  styleUrl: './table-filter.component.scss',
})
export class TableFilterComponent<T extends string> {
  readonly options = input.required<readonly T[]>();
  // The option label is the translation of this prefix plus the option.
  readonly labelKeyPrefix = input.required<string>();
  // Accessible name of the filter.
  readonly label = input.required<string>();
  readonly value = model.required<T>();
  readonly compact = input(false, { transform: booleanAttribute });

  private readonly breakpointObserver = inject(BreakpointObserver);
  protected readonly isNarrow = toSignal(this.breakpointObserver.observe(narrowQuery).pipe(map(({ matches }) => matches)), {
    initialValue: this.breakpointObserver.isMatched(narrowQuery),
  });
}
