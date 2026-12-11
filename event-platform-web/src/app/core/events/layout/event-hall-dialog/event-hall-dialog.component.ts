import { Component, DestroyRef, inject, signal } from '@angular/core';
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
import { EventLayoutClient, EventLayoutDetail } from '../event-layout.types';

// The new copy, or the refusal of a layout changed meanwhile (EVENT_LAYOUT_CHANGED, e.g. another venue
// owner chose a hall first): the opener tells it and loads the current state. Other errors stay in the
// dialog, with the choice.
export type EventHallDialogResult = { readonly layout: EventLayoutDetail } | { readonly changedMeanwhile: unknown };

export interface EventHallDialogData {
  readonly client: EventLayoutClient;
  // The current copy, when the event already has one: choosing a hall then replaces it.
  readonly current: EventLayoutDetail | null;
}

// Chooses the hall of an event (plan 8.5): the event gets its own copy of the hall's scheme. With a
// copy already there, another hall replaces it (with the changes made for this event); the same hall
// takes its scheme again. Closes with the new copy (`EventHallDialogResult`); stays open while it is
// being made. Texts: scope "eventLayout".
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

  protected readonly mode = this.data.current ? 'change' : 'choose';
  protected readonly halls = rxResource({ stream: () => this.data.client.halls() });
  protected readonly form = new FormGroup({
    hallId: new FormControl(this.data.current?.hall.id ?? '', { nonNullable: true, validators: Validators.required }),
  });
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly traceId = signal<string | undefined>(undefined);

  protected submit(): void {
    if (this.saving()) return;

    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.errorMessage.set(null);
    this.setSaving(true);
    this.data.client
      .copyHall(this.form.controls.hallId.value, this.data.current?.version ?? null)
      .pipe(
        finalize(() => this.setSaving(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (layout) => this.dialogRef.close({ layout }),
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
