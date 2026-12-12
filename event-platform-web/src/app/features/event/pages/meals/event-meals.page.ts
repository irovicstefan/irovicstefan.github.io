import { Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { isPrototypeEvent } from '../../../../core/prototype/prototype-data';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';
import { GuestMeal, guestMeals } from '../../data-access/guest.types';
import { GuestsApi } from '../../data-access/guests.api';

export interface MealRow {
  readonly meal: GuestMeal;
  readonly count: number;
  readonly unsure: number;
}

// The menus the kitchen prepares, in a fixed order; "not chosen" is the gap still to close, apart from them.
const menus = guestMeals.filter((meal) => meal !== 'notChosen');

// Meals of the event (plan 8.6, P1-12) for every member: how many meals of each menu the guests coming
// need, how many of those have not said yet whether they come, the meals still to choose, and the crew's
// meals apart, as the kitchen serves them separately. The numbers come from the API with the list; each
// row opens the guest list filtered to it, where the meals are changed (one guest or several at once).
// The venue sees meals only after activation (plan 8.2, 8.11).
@Component({
  selector: 'app-event-meals-page',
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    RouterLink,
    StatusBadgeComponent,
    TranslocoDirective,
  ],
  templateUrl: './event-meals.page.html',
})
export class EventMealsPage {
  private readonly api = inject(GuestsApi);

  // Bound from the route.
  readonly eventId = input.required<string>();

  protected readonly isDemo = computed(() => isPrototypeEvent(this.eventId()));
  private readonly realEventId = computed(() => (this.isDemo() ? undefined : this.eventId()));
  protected readonly list = rxResource({ params: this.realEventId, stream: ({ params }) => this.api.list(params) });
  protected readonly problem = computed(() => getApiProblemDetails(this.list.error()));
  protected readonly hasGuests = computed(() => !!this.list.value()?.guests.length);
  protected readonly counts = computed(() => this.list.value()?.counts);

  // Every menu, also the ones nobody has (0 tells the kitchen "none"), then the meals not chosen yet.
  protected readonly rows = computed<readonly MealRow[]>(() => {
    const meals = this.counts()?.meals ?? [];
    const row = (meal: GuestMeal): MealRow => meals.find((count) => count.meal === meal) ?? { meal, count: 0, unsure: 0 };
    return [...menus.map(row), row('notChosen')];
  });
  protected readonly guestMeals = computed(() => this.rows().reduce((sum, { count }) => sum + count, 0));
  protected readonly notChosen = computed(() => this.rows().at(-1)!.count);
  protected readonly columns = ['meal', 'count', 'unsure', 'guests'];

  // The "other" meals with their notes, for everyone coming (crew too): what the kitchen has to ask about.
  protected readonly otherMeals = computed(() =>
    (this.list.value()?.guests ?? []).filter((guest) => guest.status !== 'notComing' && guest.needsMeal && guest.meal === 'other'),
  );
  protected readonly otherColumns = ['name', 'note'];
}
