import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Observable, finalize } from 'rxjs';
import { EventLayoutEntry } from '../../../../core/events/layout/event-layout.types';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { problemMessage } from '../../../../core/http/problem-message';
import { matchesSearch } from '../../../../shared/text/search-text';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { Guest, GuestList } from '../../data-access/guest.types';

export interface EventTableGuestsDialogData {
  // With the seats its guests take now.
  readonly table: EventLayoutEntry;
  // How the table is named on the page.
  readonly tableName: string;
  // Guests coming who are at no table yet, by name.
  readonly candidates: readonly Guest[];
  // Seats the chosen guests at the table; answers with the list.
  readonly save: (guestIds: readonly string[]) => Observable<GuestList>;
}

export interface EventTableGuestsDialogResult {
  readonly list: GuestList;
  readonly count: number;
}

// Seats guests at one table from the seating page (plan 8.5 "Dodaj gosta na sto iz spiska"): the guests
// coming who are at no table yet, found by name and checked, with the seats they take against the free
// ones. More guests than seats is allowed with a warning. Guests at another table are moved from their
// own table instead, so a check here never moves anyone by surprise. Stays open, with the choice, when
// saving fails.
@Component({
  selector: 'app-event-table-guests-dialog',
  imports: [
    ErrorStateComponent,
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule,
    TranslocoDirective,
  ],
  templateUrl: './event-table-guests-dialog.component.html',
})
export class EventTableGuestsDialogComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject<MatDialogRef<EventTableGuestsDialogComponent, EventTableGuestsDialogResult>>(MatDialogRef);
  private readonly transloco = inject(TranslocoService);
  protected readonly data = inject<EventTableGuestsDialogData>(MAT_DIALOG_DATA);

  protected readonly maxSeats = this.data.table.maxSeats ?? 0;
  protected readonly free = Math.max(0, this.maxSeats - this.data.table.seats);
  protected readonly search = new FormControl('', { nonNullable: true });
  private readonly query = toSignal(this.search.valueChanges, { initialValue: '' });
  protected readonly shown = computed(() => this.data.candidates.filter(({ name }) => matchesSearch(this.query(), name)));
  // Kept while a search hides some of them.
  protected readonly chosen = signal<ReadonlySet<string>>(new Set());
  protected readonly seatsChosen = computed(
    () => this.data.candidates.filter(({ id, needsSeat }) => needsSeat && this.chosen().has(id)).length,
  );
  protected readonly over = computed(() => this.data.table.seats + this.seatsChosen() > this.maxSeats);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly traceId = signal<string | undefined>(undefined);

  protected isChosen(guest: Guest): boolean {
    return this.chosen().has(guest.id);
  }

  protected toggle(guest: Guest): void {
    this.chosen.update((ids) => {
      const next = new Set(ids);
      if (!next.delete(guest.id)) next.add(guest.id);
      return next;
    });
  }

  protected submit(): void {
    const ids = [...this.chosen()];
    if (this.saving() || !ids.length) return;

    this.errorMessage.set(null);
    this.setSaving(true);
    this.data
      .save(ids)
      .pipe(
        finalize(() => this.setSaving(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (list) => this.dialogRef.close({ list, count: ids.length }),
        error: (error: unknown) => {
          this.errorMessage.set(problemMessage(error, this.transloco));
          this.traceId.set(getApiProblemDetails(error)?.traceId);
        },
      });
  }

  private setSaving(saving: boolean): void {
    this.saving.set(saving);
    this.dialogRef.disableClose = saving;
  }
}
