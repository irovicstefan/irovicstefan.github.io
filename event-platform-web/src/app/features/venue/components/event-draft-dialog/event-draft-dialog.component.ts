import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { finalize } from 'rxjs';
import { fromDateOnly, startOfToday, toDateOnly } from '../../../../shared/date/date-only';
import { requiredText } from '../../../../shared/forms/required-text';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { VenuesApi } from '../../data-access/venues.api';
import { VenueEvent } from '../../data-access/venues.types';
import { eventNameMaxLength, venueProblemMessage } from '../../venue-events';

export interface EventDraftDialogData {
  readonly venueId: string;
  // Edits this draft; without it the dialog creates a new one.
  readonly event?: VenueEvent;
}

// Creates or edits an event draft of the venue (plan 8.2 VEN-02); closes with the saved event.
@Component({
  selector: 'app-event-draft-dialog',
  imports: [
    ErrorStateComponent,
    MatButtonModule,
    MatDatepickerModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule,
    TranslocoDirective,
  ],
  templateUrl: './event-draft-dialog.component.html',
})
export class EventDraftDialogComponent {
  private readonly api = inject(VenuesApi);
  private readonly data = inject<EventDraftDialogData>(MAT_DIALOG_DATA);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject<MatDialogRef<EventDraftDialogComponent, VenueEvent>>(MatDialogRef);
  private readonly transloco = inject(TranslocoService);

  // Texts under venuePortal.create.* or venuePortal.edit.*.
  protected readonly mode = this.data.event ? 'edit' : 'create';
  protected readonly nameMaxLength = eventNameMaxLength;
  protected readonly minDate = startOfToday();
  protected readonly form = new FormGroup({
    name: new FormControl(this.data.event?.name ?? '', {
      nonNullable: true,
      validators: [requiredText, Validators.maxLength(eventNameMaxLength)],
    }),
    date: new FormControl<Date | null>(this.data.event ? fromDateOnly(this.data.event.date) : null, Validators.required),
  });
  protected readonly saving = signal(false);
  private readonly submitError = signal<unknown>(null);
  protected readonly errorMessage = computed(() => {
    const error = this.submitError();
    return error ? venueProblemMessage(error, this.transloco) : null;
  });

  protected submit(): void {
    if (this.saving()) return;

    this.form.markAllAsTouched();
    const { name, date } = this.form.getRawValue();
    if (this.form.invalid || !date) return;

    const request = { name: name.trim(), date: toDateOnly(date) };
    const { venueId, event } = this.data;
    this.submitError.set(null);
    this.setSaving(true);
    (event ? this.api.updateEvent(venueId, event.id, request) : this.api.createEvent(venueId, request))
      .pipe(
        finalize(() => this.setSaving(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (saved) => this.dialogRef.close(saved),
        error: (error: unknown) => this.submitError.set(error),
      });
  }

  // The dialog stays open while the request runs, so its result is never lost.
  private setSaving(saving: boolean): void {
    this.saving.set(saving);
    this.dialogRef.disableClose = saving;
  }
}
