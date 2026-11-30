import { Component, computed, inject, input } from '@angular/core';
import { rxResource, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormControl, ReactiveFormsModule, ValidationErrors } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { TranslocoDirective } from '@jsverse/transloco';
import { debounceTime, distinctUntilChanged, map, startWith, switchMap } from 'rxjs';
import { AdminApi } from '../../data-access/admin.api';
import { AdminUser } from '../../data-access/admin.types';

// Text while typing, the account once one is picked from the results.
export type AccountPickerValue = AdminUser | string | null;

export function accountPickerControl(): FormControl<AccountPickerValue> {
  return new FormControl<AccountPickerValue>(null, accountRequired);
}

function accountRequired(control: AbstractControl<AccountPickerValue>): ValidationErrors | null {
  return typeof control.value === 'object' && control.value !== null ? null : { accountRequired: true };
}

// Searches active accounts by name or email and picks one. The label stays with the parent
// (`<label [for]="inputId">`), like every other field.
@Component({
  selector: 'app-account-picker',
  imports: [
    MatAutocompleteModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    ReactiveFormsModule,
    TranslocoDirective,
  ],
  templateUrl: './account-picker.component.html',
  host: { class: 'block' },
})
export class AccountPickerComponent {
  private readonly api = inject(AdminApi);

  readonly control = input.required<FormControl<AccountPickerValue>>();
  readonly inputId = input.required<string>();
  readonly readonly = input(false);
  // Accounts that cannot be picked, e.g. current members.
  readonly excludeIds = input<readonly string[]>([]);

  private readonly value$ = toObservable(this.control).pipe(switchMap((control) => control.valueChanges.pipe(startWith(control.value))));
  private readonly text$ = this.value$.pipe(
    map((value) => (typeof value === 'string' ? value.trim() : '')),
    distinctUntilChanged(),
  );
  // Typed text or a picked account; either can be cleared.
  protected readonly hasValue = toSignal(this.value$.pipe(map((value) => !!value)), { initialValue: false });
  protected readonly text = toSignal(this.text$, { initialValue: '' });
  private readonly query = toSignal(this.text$.pipe(debounceTime(250)), { initialValue: '' });
  protected readonly accounts = rxResource({
    params: () => (this.query().length >= 2 ? this.query() : undefined),
    stream: ({ params }) => this.api.searchUsers(params, true),
    defaultValue: [],
  });
  protected readonly options = computed(() => {
    const excluded = new Set(this.excludeIds());
    return this.accounts.value().filter(({ id }) => !excluded.has(id));
  });
  protected readonly pending = computed(() => this.text() !== this.query() || this.accounts.isLoading());

  // The clear button disappears with the value, so focus goes back to the input.
  protected clear(input: HTMLInputElement): void {
    this.control().setValue(null);
    input.focus();
  }

  protected readonly display = (value: AccountPickerValue) =>
    typeof value === 'string' ? value : value ? `${value.displayName} (${value.email})` : '';
}
