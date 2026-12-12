import { Component, DestroyRef, ElementRef, computed, inject, input, linkedSignal, signal, viewChild } from '@angular/core';
import { rxResource, takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatTableModule } from '@angular/material/table';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Observable, filter, finalize } from 'rxjs';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { isPrototypeEvent } from '../../../../core/prototype/prototype-data';
import { matchesSearch } from '../../../../shared/text/search-text';
import { ConfirmationDialogService } from '../../../../shared/ui/confirmation-dialog/confirmation-dialog.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { StatusBadgeComponent, StatusBadgeTone } from '../../../../shared/ui/status-badge/status-badge.component';
import { TableFilterComponent } from '../../../../shared/ui/table-filter/table-filter.component';
import {
  EventGuestDialogComponent,
  EventGuestDialogData,
  EventGuestDialogResult,
} from '../../components/event-guest-dialog/event-guest-dialog.component';
import { EventSummary } from '../../data-access/events.api';
import {
  Guest,
  GuestCategory,
  GuestList,
  GuestMeal,
  GuestStatus,
  guestCategories,
  guestMeals,
  guestStatuses,
} from '../../data-access/guest.types';
import { GuestsApi } from '../../data-access/guests.api';

type StatusFilter = 'all' | GuestStatus;
type CategoryFilter = 'all' | GuestCategory;
// "none": guests who need no meal.
type MealFilter = 'all' | 'none' | GuestMeal;
type MealChoice = GuestMeal | 'none';

const statusTones: Record<GuestStatus, StatusBadgeTone> = { expected: 'success', unknown: 'warning', notComing: 'neutral' };
const statusIcons: Record<GuestStatus, string> = { expected: 'check_circle', unknown: 'help', notComing: 'cancel' };

// The event's guest list (plan 8.4, P1-09). Owners and editors add, copy, change and delete guests, also
// several at once (status, delete); viewers read them. The counts on top come from the API with every
// change, so they always match the list. Search and filters apply to the loaded list in the browser.
@Component({
  selector: 'app-event-guests-page',
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatCheckboxModule,
    MatDividerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatMenuModule,
    MatTableModule,
    ReactiveFormsModule,
    StatusBadgeComponent,
    TableFilterComponent,
    TranslocoDirective,
  ],
  templateUrl: './event-guests.page.html',
})
export class EventGuestsPage {
  private readonly api = inject(GuestsApi);
  private readonly confirmation = inject(ConfirmationDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);
  private readonly transloco = inject(TranslocoService);
  private readonly tableRegion = viewChild<ElementRef<HTMLElement>>('tableRegion');

  // Bound from the route. The event as the portal resolved it, with the member's role (only the name for
  // the example event); the role decides the actions, the API checks them again.
  readonly eventId = input.required<string>();
  readonly event = input.required<Partial<EventSummary>>({ alias: 'workspace' });
  // Optional query parameters that open the list filtered, e.g. ?meal=notChosen from the meals page.
  readonly statusParam = input<string>(undefined, { alias: 'status' });
  readonly categoryParam = input<string>(undefined, { alias: 'category' });
  readonly mealParam = input<string>(undefined, { alias: 'meal' });

  protected readonly isDemo = computed(() => isPrototypeEvent(this.eventId()));
  private readonly realEventId = computed(() => (this.isDemo() ? undefined : this.eventId()));
  protected readonly canEdit = computed(() => this.event().role === 'owner' || this.event().role === 'editor');

  protected readonly list = rxResource({ params: this.realEventId, stream: ({ params }) => this.api.list(params) });
  protected readonly problem = computed(() => getApiProblemDetails(this.list.error()));
  protected readonly guests = computed(() => this.list.value()?.guests ?? []);
  protected readonly counts = computed(() => this.list.value()?.counts);
  protected readonly guestLimit = computed(() => this.list.value()?.guestLimit ?? 0);
  // Only owners and editors can act on it, so only they are told.
  protected readonly atLimit = computed(() => this.canEdit() && this.list.hasValue() && this.guests().length >= this.guestLimit());

  protected readonly statusIcons = statusIcons;
  protected readonly trackById = (_: number, guest: Guest) => guest.id;
  protected readonly statusFilters: readonly StatusFilter[] = ['all', ...guestStatuses];
  protected readonly categoryFilters: readonly CategoryFilter[] = ['all', ...guestCategories];
  protected readonly mealFilters: readonly MealFilter[] = ['all', 'none', ...guestMeals];
  protected readonly statuses = guestStatuses;
  protected readonly search = new FormControl('', { nonNullable: true });
  private readonly query = toSignal(this.search.valueChanges, { initialValue: '' });
  protected readonly statusFilter = linkedSignal(() => oneOf(this.statusParam(), this.statusFilters));
  protected readonly categoryFilter = linkedSignal(() => oneOf(this.categoryParam(), this.categoryFilters));
  protected readonly mealFilter = linkedSignal(() => oneOf(this.mealParam(), this.mealFilters));
  // The meals the selection bar offers: a menu, or none at all.
  protected readonly mealChoices: readonly MealChoice[] = [...guestMeals, 'none'];
  protected readonly filtered = computed(
    () => !!this.query().trim() || this.statusFilter() !== 'all' || this.categoryFilter() !== 'all' || this.mealFilter() !== 'all',
  );
  protected readonly rows = computed(() => {
    const query = this.query();
    const status = this.statusFilter();
    const category = this.categoryFilter();
    const meal = this.mealFilter();
    return this.guests().filter(
      (guest) =>
        (status === 'all' || guest.status === status) &&
        (category === 'all' || guest.category === category) &&
        (meal === 'all' || (meal === 'none' ? !guest.needsMeal : guest.needsMeal && guest.meal === meal)) &&
        matchesSearch(query, guest.name, guest.mealNote ?? '', guest.venueNote ?? '', guest.privateNote ?? ''),
    );
  });

  // Ids of the selected guests, always among the shown ones: a guest hidden by a search or a filter, or
  // deleted meanwhile, drops out, so an action never reaches a guest that is not on the screen.
  private readonly selection = linkedSignal<readonly Guest[], ReadonlySet<string>>({
    source: this.rows,
    computation: (rows, previous) => {
      const shown = new Set(rows.map(({ id }) => id));
      return new Set([...(previous?.value ?? [])].filter((id) => shown.has(id)));
    },
  });
  protected readonly selected = computed(() => this.rows().filter(({ id }) => this.selection().has(id)));
  protected readonly allSelected = computed(() => this.rows().length > 0 && this.selected().length === this.rows().length);
  protected readonly columns = computed(() =>
    this.canEdit() ? ['select', 'name', 'category', 'status', 'meal', 'notes', 'actions'] : ['name', 'category', 'status', 'meal', 'notes'],
  );

  protected readonly running = signal(false);

  // Table cells get their row untyped, so the lookup takes a Guest.
  protected statusTone(guest: Guest): StatusBadgeTone {
    return statusTones[guest.status];
  }

  protected isSelected(guest: Guest): boolean {
    return this.selection().has(guest.id);
  }

  protected toggle(guest: Guest): void {
    this.selection.update((ids) => {
      const next = new Set(ids);
      if (!next.delete(guest.id)) next.add(guest.id);
      return next;
    });
  }

  protected toggleAll(): void {
    this.selection.set(this.allSelected() ? new Set() : new Set(this.rows().map(({ id }) => id)));
  }

  protected selectAll(): void {
    this.selection.set(new Set(this.rows().map(({ id }) => id)));
  }

  protected clearSelection(): void {
    this.selection.set(new Set());
  }

  // The button that clears the selection disappears with it, so the focus goes back to the table.
  protected deselect(): void {
    this.clearSelection();
    this.tableRegion()?.nativeElement.focus();
  }

  protected showAll(): void {
    this.search.setValue('');
    this.statusFilter.set('all');
    this.categoryFilter.set('all');
    this.mealFilter.set('all');
  }

  // Shows or edits a guest, or adds one (a copy of `copyOf` when given).
  protected open({ guest, copyOf }: { guest?: Guest; copyOf?: Guest } = {}): void {
    const eventId = this.eventId();
    this.dialog
      .open<EventGuestDialogComponent, EventGuestDialogData, EventGuestDialogResult>(EventGuestDialogComponent, {
        data: {
          guest,
          copyOf,
          readonly: !this.canEdit(),
          guests: this.guests,
          save: (details) => (guest ? this.api.update(eventId, guest.id, details) : this.api.create(eventId, details)),
          saved: (list) => this.list.set(list),
        },
        width: '36rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe((name) => this.notification.success(this.translate(guest ? 'saved' : 'added', { name })));
  }

  // One guest from its row menu, or the selected ones.
  protected setStatus(guests: readonly Guest[], status: GuestStatus): void {
    if (this.running() || !guests.length) return;

    const label = this.translate(`status.${status}`);
    this.run(this.api.setStatus(this.eventId(), ids(guests), status), () =>
      guests.length === 1
        ? this.translate('statusSetOne', { name: guests[0].name, status: label })
        : this.translate('statusSetMany', { count: guests.length, status: label }),
    );
  }

  protected setMeal(guests: readonly Guest[], choice: MealChoice): void {
    if (this.running() || !guests.length) return;

    const label = this.translate(choice === 'none' ? 'noMeal' : `meal.${choice}`);
    const request = this.api.setMeal(this.eventId(), ids(guests), choice !== 'none', choice === 'none' ? 'notChosen' : choice);
    this.run(request, () => this.translate('mealSetMany', { count: guests.length, meal: label }));
  }

  protected delete(guests: readonly Guest[]): void {
    if (this.running() || !guests.length) return;

    const one = guests.length === 1;
    const params = { name: guests[0].name, count: guests.length };
    const key = one ? 'deleteOne' : 'deleteMany';
    this.confirmation
      .confirm({
        title: this.translate(`${key}.title`, params),
        message: this.translate(`${key}.message`, params),
        confirmLabel: this.translate(`${key}.confirm`),
        tone: 'danger',
      })
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        const eventId = this.eventId();
        const request = one ? this.api.delete(eventId, guests[0].id) : this.api.deleteMany(eventId, ids(guests));
        this.run(request, () => this.translate(`${key}.done`, params));
      });
  }

  // Runs a change of several rows or of a row that may disappear; the selection and the focus, which
  // was on a control that may be gone, move back to the table.
  private run(request: Observable<GuestList>, done: () => string): void {
    this.running.set(true);
    request
      .pipe(
        finalize(() => this.running.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (list) => {
          this.list.set(list);
          this.clearSelection();
          this.notification.success(done());
          this.tableRegion()?.nativeElement.focus();
        },
        error: (error: unknown) => {
          const problem = getApiProblemDetails(error);
          this.notification.error(problem?.detail || this.transloco.translate('common.actionFailed'));
          if (problem?.status === 403 || problem?.status === 404) this.list.reload();
        },
      });
  }

  private translate(key: string, params?: Record<string, unknown>): string {
    return this.transloco.translate(`eventPortal.guests.${key}`, params);
  }
}

// The query parameter when it names a filter option, otherwise every guest.
function oneOf<T extends string>(value: string | undefined, options: readonly T[]): T {
  return options.find((option) => option === value) ?? options[0];
}

function ids(guests: readonly Guest[]): string[] {
  return guests.map(({ id }) => id);
}
