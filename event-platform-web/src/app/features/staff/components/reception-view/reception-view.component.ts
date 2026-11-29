import { Component, computed, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { TranslocoDirective } from '@jsverse/transloco';
import { prototypeGuests } from '../../../../core/prototype/prototype-data';
import { matchesSearch } from '../../../../shared/text/search-text';

// Reception at the entrance: type part of a name and see the table at once; guests by table
// when nothing is typed. Names only: no contacts, meals or private notes.
@Component({
  selector: 'app-reception-view',
  imports: [MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, ReactiveFormsModule, TranslocoDirective],
  templateUrl: './reception-view.component.html',
  styleUrl: './reception-view.component.scss',
})
export class ReceptionViewComponent {
  readonly eventId = input.required<string>();

  protected readonly search = new FormControl('', { nonNullable: true });
  private readonly query = toSignal(this.search.valueChanges, { initialValue: '' });

  private readonly guests = computed(() => prototypeGuests(this.eventId()));
  protected readonly results = computed(() =>
    this.query().trim() ? this.guests().filter(({ name }) => matchesSearch(this.query(), name)) : [],
  );
  protected readonly tables = computed(() => {
    const numbers = [...new Set(this.guests().map(({ table }) => table))].sort((a, b) => a - b);
    return numbers.map((number) => ({
      number,
      guests: this.guests()
        .filter(({ table }) => table === number)
        .map(({ name }) => name),
    }));
  });
}
