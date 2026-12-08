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
import { Observable, catchError, finalize, map, of, switchMap } from 'rxjs';
import { fromDateOnly, startOfToday, toDateOnly } from '../../../../shared/date/date-only';
import { emailAddress, emailAddressMaxLength } from '../../../../shared/forms/email-address';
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

// The saved event and, for a new one with an organizer address, how the invitation went. The event
// exists even when the invitation did not go out; it can be sent again from the event page.
export interface EventDraftDialogResult {
  readonly event: VenueEvent;
  readonly invitation?:
    | { readonly email: string; readonly outcome: 'sent' | 'notSent' }
    | { readonly email: string; readonly outcome: 'failed'; readonly reason: string };
}

// Creates or edits an event draft of the venue (plan 8.2 VEN-02). A new draft may invite its
// organizer by email right away (plan 16.9); closes with the saved event.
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
  private readonly dialogRef = inject<MatDialogRef<EventDraftDialogComponent, EventDraftDialogResult>>(MatDialogRef);
  private readonly transloco = inject(TranslocoService);

  // Texts under venuePortal.create.* or venuePortal.edit.*.
  protected readonly mode = this.data.event ? 'edit' : 'create';
  protected readonly nameMaxLength = eventNameMaxLength;
  protected readonly minDate = startOfToday();
  protected readonly emailMaxLength = emailAddressMaxLength;
  protected readonly form = new FormGroup({
    name: new FormControl(this.data.event?.name ?? '', {
      nonNullable: true,
      validators: [requiredText, Validators.maxLength(eventNameMaxLength)],
    }),
    date: new FormControl<Date | null>(this.data.event ? fromDateOnly(this.data.event.date) : null, Validators.required),
    // Only for a new draft.
    organizerEmail: new FormControl('', { nonNullable: true, validators: emailAddress }),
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
    const { name, date, organizerEmail } = this.form.getRawValue();
    if (this.form.invalid || !date) return;

    const request = { name: name.trim(), date: toDateOnly(date) };
    const { venueId, event } = this.data;
    const email = organizerEmail.trim();
    this.submitError.set(null);
    this.setSaving(true);
    (event
      ? this.api.updateEvent(venueId, event.id, request).pipe(map((saved): EventDraftDialogResult => ({ event: saved })))
      : this.api.createEvent(venueId, request).pipe(switchMap((created) => (email ? this.invite(created, email) : of({ event: created }))))
    )
      .pipe(
        finalize(() => this.setSaving(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (result) => this.dialogRef.close(result),
        error: (error: unknown) => this.submitError.set(error),
      });
  }

  // A failed invitation does not undo the new event: the dialog closes and the page says what happened.
  private invite(event: VenueEvent, email: string): Observable<EventDraftDialogResult> {
    return this.api.issueOwnerInvitation(this.data.venueId, event.id, email).pipe(
      map((link): EventDraftDialogResult => ({ event, invitation: { email, outcome: link.emailSent ? 'sent' : 'notSent' } })),
      catchError((error: unknown) =>
        of<EventDraftDialogResult>({
          event,
          invitation: { email, outcome: 'failed', reason: venueProblemMessage(error, this.transloco) },
        }),
      ),
    );
  }

  // The dialog stays open while the request runs, so its result is never lost.
  private setSaving(saving: boolean): void {
    this.saving.set(saving);
    this.dialogRef.disableClose = saving;
  }
}
