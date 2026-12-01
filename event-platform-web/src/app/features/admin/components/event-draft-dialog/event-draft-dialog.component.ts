import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { finalize } from 'rxjs';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { fromDateOnly, startOfToday, toDateOnly } from '../../../../shared/date/date-only';
import { requiredText } from '../../../../shared/forms/required-text';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { adminProblemMessage } from '../../admin-problem';
import { AdminApi } from '../../data-access/admin.api';
import { AdminEvent } from '../../data-access/admin.types';
import { eventNameMaxLength } from '../../event-form';

export interface EventDraftDialogData {
  // Edits this draft (its venue stays); without it the dialog creates a new one for a chosen venue.
  readonly event?: AdminEvent;
}

// Creates an event draft for a partner venue the admin picks (plan 5.2, 8.3 EVT-01), or edits the
// name and date of one; closes with the saved event.
@Component({
  selector: 'app-admin-event-draft-dialog',
  imports: [
    ErrorStateComponent,
    MatButtonModule,
    MatDatepickerModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    ReactiveFormsModule,
    TranslocoDirective,
  ],
  templateUrl: './event-draft-dialog.component.html',
})
export class EventDraftDialogComponent {
  private readonly api = inject(AdminApi);
  private readonly event = inject<EventDraftDialogData | null>(MAT_DIALOG_DATA, { optional: true })?.event;
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject<MatDialogRef<EventDraftDialogComponent, AdminEvent>>(MatDialogRef);
  private readonly transloco = inject(TranslocoService);

  protected readonly editing = !!this.event;
  // Only active venues can get new events; editing keeps the venue, so none are loaded.
  protected readonly venues = rxResource({
    params: () => (this.editing ? undefined : true),
    stream: () => this.api.listVenues(),
    defaultValue: [],
  });
  protected readonly activeVenues = computed(() => this.venues.value().filter((venue) => venue.isActive));
  protected readonly nameMaxLength = eventNameMaxLength;
  protected readonly minDate = startOfToday();
  protected readonly form = new FormGroup({
    // Disabled (and so not validated) when editing.
    venueId: new FormControl({ value: '', disabled: this.editing }, { nonNullable: true, validators: Validators.required }),
    name: new FormControl(this.event?.name ?? '', {
      nonNullable: true,
      validators: [requiredText, Validators.maxLength(eventNameMaxLength)],
    }),
    date: new FormControl<Date | null>(this.event ? fromDateOnly(this.event.date) : null, Validators.required),
  });
  protected readonly saving = signal(false);
  private readonly submitError = signal<unknown>(null);
  protected readonly errorMessage = computed(() => {
    const error = this.submitError();
    return error ? adminProblemMessage(error, this.transloco) : null;
  });

  protected submit(): void {
    if (this.saving()) return;

    this.form.markAllAsTouched();
    const { venueId, name, date } = this.form.getRawValue();
    if (this.form.invalid || !date) return;

    const request = { name: name.trim(), date: toDateOnly(date) };
    this.submitError.set(null);
    this.setSaving(true);
    (this.event ? this.api.updateEvent(this.event.id, request) : this.api.createEvent({ ...request, venueId }))
      .pipe(
        finalize(() => this.setSaving(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (saved) => this.dialogRef.close(saved),
        error: (error: unknown) => {
          this.submitError.set(error);
          // The venue was deactivated meanwhile: refresh the choices.
          if (!this.editing && getApiProblemDetails(error)?.code === 'VENUE_UNAVAILABLE') {
            this.form.controls.venueId.reset();
            this.venues.reload();
          }
        },
      });
  }

  // The dialog stays open while the request runs, so its result is never lost.
  private setSaving(saving: boolean): void {
    this.saving.set(saving);
    this.dialogRef.disableClose = saving;
  }
}
