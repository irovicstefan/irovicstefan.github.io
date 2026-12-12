import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { finalize } from 'rxjs';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { getApiProblemDetails } from '../../../http/api-problem-details';
import { problemMessage } from '../../../http/problem-message';
import { EventLayoutClient, EventLayouts } from '../event-layout.types';

// The event's halls with the added one, or the refusal of a hall added meanwhile (EVENT_LAYOUT_CHANGED,
// e.g. another venue owner added it first): the opener tells it and loads the current state. Other
// errors stay in the dialog, with the choice.
export type EventHallDialogResult = { readonly layouts: EventLayouts; readonly hallName: string } | { readonly changedMeanwhile: unknown };

export interface EventHallDialogData {
  readonly client: EventLayoutClient;
  // The halls the event has already; they are no choice.
  readonly addedHallIds: readonly string[];
}

// Adds a hall of the venue to an event (plan 8.5): the event gets its own copy of the hall's scheme.
// Closes with all of the event's halls (`EventHallDialogResult`); stays open while the copy is being
// made. Texts: scope "eventLayout".
@Component({
  selector: 'app-event-hall-dialog',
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
  templateUrl: './event-hall-dialog.component.html',
})
export class EventHallDialogComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject<MatDialogRef<EventHallDialogComponent, EventHallDialogResult>>(MatDialogRef);
  private readonly transloco = inject(TranslocoService);
  protected readonly data = inject<EventHallDialogData>(MAT_DIALOG_DATA);

  protected readonly halls = rxResource({ stream: () => this.data.client.halls() });
  // The venue's halls the event does not have yet.
  protected readonly choices = computed(() =>
    this.halls.hasValue() ? this.halls.value().filter(({ id }) => !this.data.addedHallIds.includes(id)) : [],
  );
  protected readonly form = new FormGroup({
    hallId: new FormControl('', { nonNullable: true, validators: Validators.required }),
  });
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly traceId = signal<string | undefined>(undefined);

  protected submit(): void {
    if (this.saving()) return;

    this.form.markAllAsTouched();
    const hallId = this.form.controls.hallId.value;
    const hall = this.choices().find(({ id }) => id === hallId);
    if (this.form.invalid || !hall) return;

    this.errorMessage.set(null);
    this.setSaving(true);
    this.data.client
      .addHall(hallId)
      .pipe(
        finalize(() => this.setSaving(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (layouts) => this.dialogRef.close({ layouts, hallName: hall.name }),
        error: (error: unknown) => {
          const problem = getApiProblemDetails(error);
          if (problem?.code === 'EVENT_LAYOUT_CHANGED') {
            this.dialogRef.close({ changedMeanwhile: error });
            return;
          }
          this.errorMessage.set(problemMessage(error, this.transloco));
          this.traceId.set(problem?.traceId);
          // A hall deleted meanwhile disappears from the choices.
          this.halls.reload();
        },
      });
  }

  private setSaving(saving: boolean): void {
    this.saving.set(saving);
    this.dialogRef.disableClose = saving;
  }
}
