import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Observable, finalize } from 'rxjs';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { problemMessage } from '../../../../core/http/problem-message';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { SeatTable, occupancyAt, occupancyOf, seatName } from '../../data-access/guest-seating';
import { Guest, GuestList } from '../../data-access/guest.types';

export interface EventSeatDialogData {
  // The guests to seat, all coming (a guest who is not coming has no table).
  readonly guests: readonly Guest[];
  // The whole list, for the seats already taken at each table.
  readonly allGuests: readonly Guest[];
  // Chosen guests left out because they are not coming.
  readonly skipped: number;
  readonly tables: ReadonlyMap<string, SeatTable>;
  // Seats the guests at the table, or takes them off their tables (null); answers with the list.
  readonly save: (tableId: string | null) => Observable<GuestList>;
}

export interface EventSeatDialogResult {
  readonly list: GuestList;
  // Null when the guests were taken off their tables.
  readonly tableId: string | null;
}

interface SeatOption {
  readonly id: string;
  readonly text: string;
  // Seats taken at the table once the guests sit there, and its most seats.
  readonly after: number;
  readonly maxSeats: number;
}

// Seats one or several guests at a table (plan 8.5): the tables of every hall in use, each with its free
// seats, the guests' current table first in mind. Moving is seating at another table. A table that would
// get more guests than seats is allowed with a warning, as the organizer may still move someone or ask the
// venue for more seats; unused tables are not offered. Closes with the list; stays open, with the choice,
// when saving fails.
@Component({
  selector: 'app-event-seat-dialog',
  imports: [
    ErrorStateComponent,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    ReactiveFormsModule,
    TranslocoDirective,
  ],
  templateUrl: './event-seat-dialog.component.html',
})
export class EventSeatDialogComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject<MatDialogRef<EventSeatDialogComponent, EventSeatDialogResult>>(MatDialogRef);
  private readonly transloco = inject(TranslocoService);
  protected readonly data = inject<EventSeatDialogData>(MAT_DIALOG_DATA);

  // The table all the guests share, if they do.
  private readonly sharedTableId = (() => {
    const tableIds = new Set(this.data.guests.map(({ tableId }) => tableId));
    return tableIds.size === 1 ? [...tableIds][0] : null;
  })();
  protected readonly current = this.sharedTableId ? (this.data.tables.get(this.sharedTableId) ?? null) : null;
  protected readonly seated = this.data.guests.filter(({ tableId }) => tableId).length;
  protected readonly seatsNeeded = this.data.guests.filter(({ needsSeat }) => needsSeat).length;

  // By hall (named only with several halls), unused tables left out.
  protected readonly groups = (() => {
    const occupancy = occupancyOf(this.data.allGuests);
    const groups = new Map<string, SeatOption[]>();
    for (const { table, hallName } of this.data.tables.values()) {
      if (table.isUnused) continue;
      // The guests already at this table keep their seats there.
      const staying = this.data.guests.filter(({ tableId, needsSeat }) => tableId === table.id && needsSeat).length;
      const taken = occupancyAt(occupancy, table.id).seats;
      const maxSeats = table.maxSeats ?? 0;
      const option: SeatOption = {
        id: table.id,
        text: this.transloco.translate(taken > maxSeats ? 'eventPortal.seat.optionOver' : 'eventPortal.seat.option', {
          table: this.nameOf(table.id),
          free: Math.max(0, maxSeats - taken),
          taken,
          seats: maxSeats,
        }),
        after: taken - staying + this.seatsNeeded,
        maxSeats,
      };
      groups.set(hallName, [...(groups.get(hallName) ?? []), option]);
    }
    return [...groups].map(([hallName, options]) => ({ hallName, options }));
  })();
  protected readonly severalHalls = this.groups.length > 1;

  protected readonly form = new FormGroup({ table: new FormControl<string | null>(this.sharedTableId) });
  private readonly tableId = toSignal(this.form.controls.table.valueChanges, { initialValue: this.sharedTableId });
  protected readonly chosen = computed(() => {
    const id = this.tableId();
    return this.groups.flatMap(({ options }) => options).find((option) => option.id === id) ?? null;
  });
  protected readonly saving = signal<'seat' | 'unseat' | null>(null);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly traceId = signal<string | undefined>(undefined);

  protected nameOf(tableId: string): string {
    const seat = this.data.tables.get(tableId);
    return seat ? seatName(seat, (key, params) => this.transloco.translate(key, params)) : '';
  }

  protected submit(): void {
    const tableId = this.form.controls.table.value;
    if (this.saving() || !tableId) return;
    // Everyone sits there already.
    if (this.data.guests.every((guest) => guest.tableId === tableId)) {
      this.dialogRef.close();
      return;
    }
    this.run('seat', tableId);
  }

  protected unseat(): void {
    if (!this.saving()) this.run('unseat', null);
  }

  private run(action: 'seat' | 'unseat', tableId: string | null): void {
    this.errorMessage.set(null);
    this.setSaving(action);
    this.data
      .save(tableId)
      .pipe(
        finalize(() => this.setSaving(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (list) => this.dialogRef.close({ list, tableId }),
        error: (error: unknown) => {
          this.errorMessage.set(problemMessage(error, this.transloco));
          this.traceId.set(getApiProblemDetails(error)?.traceId);
        },
      });
  }

  private setSaving(saving: 'seat' | 'unseat' | null): void {
    this.saving.set(saving);
    this.dialogRef.disableClose = saving !== null;
  }
}
