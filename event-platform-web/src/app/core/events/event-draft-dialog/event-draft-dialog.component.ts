import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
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
import { fromDateOnly, startOfToday, toDateOnly } from '../../../shared/date/date-only';
import { emailAddress, emailAddressMaxLength } from '../../../shared/forms/email-address';
import { requiredText } from '../../../shared/forms/required-text';
import { ErrorStateComponent } from '../../../shared/ui/error-state/error-state.component';
import { NotificationService } from '../../../shared/ui/notification/notification.service';
import { getApiProblemDetails } from '../../http/api-problem-details';
import { problemMessage } from '../../http/problem-message';
import { HallSummary } from '../../venues/halls/hall.types';
import { EventDraftRequest, OwnerInvitationLink, VenueEvent, eventNameMaxLength } from '../venue-event';

export interface EventDraftVenue {
  readonly id: string;
  readonly name: string;
  readonly city: string;
}

export interface EventDraftDialogData {
  // Edits this draft (its venue stays); without it the dialog creates a new one.
  readonly event?: VenueEvent;
  // The admin chooses the venue of a new draft from these active venues; a venue portal passes none.
  readonly venues?: Observable<readonly EventDraftVenue[]>;
  // The halls of the new draft's venue (`venueId` as in `save`), to choose the ones whose schemes the event
  // copies; without it the dialog offers no choice.
  readonly halls?: (venueId: string | null) => Observable<readonly HallSummary[]>;
  // `venueId` is the chosen venue, or null without a choice.
  readonly save: (request: EventDraftRequest, venueId: string | null) => Observable<VenueEvent>;
  readonly inviteOrganizer: (eventId: string, email: string) => Observable<OwnerInvitationLink>;
}

// The saved event and, for a new one with an organizer address, how the invitation went. The event
// exists even when the invitation did not go out; it can be sent again from the event page.
export interface EventDraftDialogResult {
  readonly event: VenueEvent;
  readonly invitation?:
    | { readonly email: string; readonly outcome: 'sent' | 'notSent' }
    | { readonly email: string; readonly outcome: 'failed'; readonly reason: string };
}

// One message for a new event and, when an address was given, its invitation.
export function announceCreatedEvent(
  { event, invitation }: EventDraftDialogResult,
  notification: NotificationService,
  transloco: TranslocoService,
): void {
  const t = (key: string, params: Record<string, string> = {}) => transloco.translate(`eventDraft.${key}`, { name: event.name, ...params });
  if (!invitation) notification.success(t('created'));
  else if (invitation.outcome === 'failed') notification.warning(t('createdNotInvited', { reason: invitation.reason }));
  else if (invitation.outcome === 'sent') notification.success(t('createdInvited', { email: invitation.email }));
  else notification.warning(t('createdNotSent'));
}

// Creates or edits an event draft of a partner venue (plan 8.2 VEN-02, 8.3 EVT-01), in the venue portal
// and in the admin portal (which chooses the venue). A new draft gets its halls (plan 8.5): the venue's
// only hall without asking, one or several of several halls when chosen here, or later on the event page. It may invite
// its organizer by email right away (plan 16.9); the dialog closes with the saved event. After the
// organizer accepts, editing changes only the date. Texts: scope "eventDraft".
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
    MatSelectModule,
    ReactiveFormsModule,
    TranslocoDirective,
  ],
  templateUrl: './event-draft-dialog.component.html',
})
export class EventDraftDialogComponent {
  private readonly data = inject<EventDraftDialogData>(MAT_DIALOG_DATA);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject<MatDialogRef<EventDraftDialogComponent, EventDraftDialogResult>>(MatDialogRef);
  private readonly transloco = inject(TranslocoService);

  protected readonly mode = this.data.event ? 'edit' : 'create';
  // Once an organizer owns the event the name is theirs; the venue still changes the date, which is
  // agreed with it (plan 19.1). The name is sent unchanged.
  protected readonly owned = !!this.data.event?.organizers.length;
  protected readonly choosesVenue = !this.data.event && !!this.data.venues;
  protected readonly venues = rxResource({
    params: () => (this.choosesVenue ? this.data.venues : undefined),
    stream: ({ params }) => params,
  });
  protected readonly nameMaxLength = eventNameMaxLength;
  // A saved date in the past stays valid, so an event can still be renamed after its day.
  protected readonly minDate = minimumDate(this.data.event);
  protected readonly emailMaxLength = emailAddressMaxLength;
  protected readonly form = new FormGroup({
    // Disabled (and so not validated) without a venue choice.
    venueId: new FormControl({ value: '', disabled: !this.choosesVenue }, { nonNullable: true, validators: Validators.required }),
    name: new FormControl(
      { value: this.data.event?.name ?? '', disabled: this.owned },
      { nonNullable: true, validators: [requiredText, Validators.maxLength(eventNameMaxLength)] },
    ),
    date: new FormControl<Date | null>(this.data.event ? fromDateOnly(this.data.event.date) : null, Validators.required),
    // Only for a new draft; none chooses later.
    hallIds: new FormControl<readonly string[]>([], { nonNullable: true }),
    // Only for a new draft.
    organizerEmail: new FormControl('', { nonNullable: true, validators: emailAddress }),
  });
  private readonly chosenVenue = toSignal(this.form.controls.venueId.valueChanges, { initialValue: '' });
  // The halls of the new draft's venue: the own venue, or the one the admin chose.
  protected readonly halls = rxResource({
    params: () => {
      if (this.mode !== 'create' || !this.data.halls) return undefined;
      const venueId = this.choosesVenue ? this.chosenVenue() : null;
      return this.choosesVenue && !venueId ? undefined : { venueId };
    },
    stream: ({ params }) => this.data.halls!(params.venueId),
  });
  protected readonly saving = signal(false);
  private readonly submitError = signal<unknown>(null);
  protected readonly errorMessage = computed(() => {
    const error = this.submitError();
    return error ? problemMessage(error, this.transloco) : null;
  });

  constructor() {
    // Halls of another venue are no choice.
    this.form.controls.venueId.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.form.controls.hallIds.reset());
  }

  protected submit(): void {
    if (this.saving()) return;

    this.form.markAllAsTouched();
    const { venueId, name, date, hallIds, organizerEmail } = this.form.getRawValue();
    if (this.form.invalid || !date) return;

    const request = {
      ...(this.owned ? {} : { name: name.trim() }),
      date: toDateOnly(date),
      ...(this.mode === 'create' ? { hallIds } : {}),
    };
    const email = organizerEmail.trim();
    this.submitError.set(null);
    this.setSaving(true);
    this.data
      .save(request, this.choosesVenue ? venueId : null)
      .pipe(
        switchMap((saved) => (this.data.event || !email ? of<EventDraftDialogResult>({ event: saved }) : this.invite(saved, email))),
        finalize(() => this.setSaving(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (result) => this.dialogRef.close(result),
        error: (error: unknown) => {
          this.submitError.set(error);
          // The venue was deactivated meanwhile: refresh the choices.
          if (this.choosesVenue && getApiProblemDetails(error)?.code === 'VENUE_UNAVAILABLE') {
            this.form.controls.venueId.reset();
            this.venues.reload();
          }
        },
      });
  }

  // A failed invitation does not undo the new event: the dialog closes and the page says what happened.
  private invite(event: VenueEvent, email: string): Observable<EventDraftDialogResult> {
    return this.data.inviteOrganizer(event.id, email).pipe(
      map((link): EventDraftDialogResult => ({ event, invitation: { email, outcome: link.emailSent ? 'sent' : 'notSent' } })),
      catchError((error: unknown) =>
        of<EventDraftDialogResult>({ event, invitation: { email, outcome: 'failed', reason: problemMessage(error, this.transloco) } }),
      ),
    );
  }

  // The dialog stays open while the request runs, so its result is never lost.
  private setSaving(saving: boolean): void {
    this.saving.set(saving);
    this.dialogRef.disableClose = saving;
  }
}

function minimumDate(event: VenueEvent | undefined): Date {
  const today = startOfToday();
  const saved = event ? fromDateOnly(event.date) : null;
  return saved && saved < today ? saved : today;
}
