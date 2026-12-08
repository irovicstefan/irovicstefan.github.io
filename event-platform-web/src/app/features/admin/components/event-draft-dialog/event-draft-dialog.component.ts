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
import { Observable, catchError, finalize, map, of, switchMap } from 'rxjs';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { fromDateOnly, startOfToday, toDateOnly } from '../../../../shared/date/date-only';
import { emailAddress, emailAddressMaxLength } from '../../../../shared/forms/email-address';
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

// The saved event and, for a new one with an organizer address, how the invitation went. The event
// exists even when the invitation did not go out; it can be sent again from the event page.
export interface EventDraftDialogResult {
  readonly event: AdminEvent;
  readonly invitation?:
    | { readonly email: string; readonly outcome: 'sent' | 'notSent' }
    | { readonly email: string; readonly outcome: 'failed'; readonly reason: string };
}

// Creates an event draft for a partner venue the admin picks (plan 5.2, 8.3 EVT-01), optionally
// inviting its organizer by email right away (plan 16.9), or edits the name and date of one; closes
// with the saved event.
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
  private readonly dialogRef = inject<MatDialogRef<EventDraftDialogComponent, EventDraftDialogResult>>(MatDialogRef);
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
  protected readonly emailMaxLength = emailAddressMaxLength;
  protected readonly form = new FormGroup({
    // Disabled (and so not validated) when editing.
    venueId: new FormControl({ value: '', disabled: this.editing }, { nonNullable: true, validators: Validators.required }),
    name: new FormControl(this.event?.name ?? '', {
      nonNullable: true,
      validators: [requiredText, Validators.maxLength(eventNameMaxLength)],
    }),
    date: new FormControl<Date | null>(this.event ? fromDateOnly(this.event.date) : null, Validators.required),
    // Only for a new draft.
    organizerEmail: new FormControl('', { nonNullable: true, validators: emailAddress }),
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
    const { venueId, name, date, organizerEmail } = this.form.getRawValue();
    if (this.form.invalid || !date) return;

    const request = { name: name.trim(), date: toDateOnly(date) };
    const email = organizerEmail.trim();
    this.submitError.set(null);
    this.setSaving(true);
    (this.event
      ? this.api.updateEvent(this.event.id, request).pipe(map((saved): EventDraftDialogResult => ({ event: saved })))
      : this.api
          .createEvent({ ...request, venueId })
          .pipe(switchMap((created) => (email ? this.invite(created, email) : of({ event: created }))))
    )
      .pipe(
        finalize(() => this.setSaving(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (result) => this.dialogRef.close(result),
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

  // A failed invitation does not undo the new event: the dialog closes and the page says what happened.
  private invite(event: AdminEvent, email: string): Observable<EventDraftDialogResult> {
    return this.api.issueOwnerInvitation(event.id, email).pipe(
      map((link): EventDraftDialogResult => ({ event, invitation: { email, outcome: link.emailSent ? 'sent' : 'notSent' } })),
      catchError((error: unknown) =>
        of<EventDraftDialogResult>({
          event,
          invitation: { email, outcome: 'failed', reason: adminProblemMessage(error, this.transloco) },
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
