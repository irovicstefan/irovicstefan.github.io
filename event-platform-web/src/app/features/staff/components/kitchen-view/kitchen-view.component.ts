import { Component, computed, input } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { TranslocoDirective } from '@jsverse/transloco';
import { prototypeGuests, prototypeMeals } from '../../../../core/prototype/prototype-data';

// Kitchen: meal totals by type and meals per table. Counts only: no names, contacts or notes.
@Component({
  selector: 'app-kitchen-view',
  imports: [MatTableModule, TranslocoDirective],
  templateUrl: './kitchen-view.component.html',
  styleUrl: './kitchen-view.component.scss',
})
export class KitchenViewComponent {
  readonly eventId = input.required<string>();

  protected readonly meals = prototypeMeals;
  protected readonly columns = ['table', ...prototypeMeals];

  private readonly guests = computed(() => prototypeGuests(this.eventId()));
  protected readonly totals = computed(() =>
    prototypeMeals.map((meal) => ({ meal, count: this.guests().filter((guest) => guest.meal === meal).length })),
  );
  protected readonly tables = computed(() => {
    const numbers = [...new Set(this.guests().map(({ table }) => table))].sort((a, b) => a - b);
    return numbers.map((number) => {
      const atTable = this.guests().filter(({ table }) => table === number);
      return {
        number,
        counts: Object.fromEntries(prototypeMeals.map((meal) => [meal, atTable.filter((guest) => guest.meal === meal).length])),
      };
    });
  });
}
