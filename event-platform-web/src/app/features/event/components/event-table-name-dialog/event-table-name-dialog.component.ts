import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Observable, finalize } from 'rxjs';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { problemMessage } from '../../../../core/http/problem-message';
import { EventLayoutEntry, EventLayouts, eventTableNameMaxLength } from '../../../../core/events/layout/event-layout.types';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';

export interface EventTableNameDialogData {
  readonly table: EventLayoutEntry;
  // How the table is named on the page, with its hall when the event has several.
  readonly label: string;
  // Saves the name (null removes it) and answers with all halls.
  readonly save: (name: string | null) => Observable<EventLayouts>;
}

// Names a table for this event only (plan 8.5), e.g. "Photographers and band"; the hall keeps its
// label. An empty name removes it. Closes with all halls and stays open, with the typed name,
// when saving fails.
@Component({
  selector: 'app-event-table-name-dialog',
  imports: [
    ErrorStateComponent,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule,
    TranslocoDirective,
  ],
  templateUrl: './event-table-name-dialog.component.html',
})
export class EventTableNameDialogComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject<MatDialogRef<EventTableNameDialogComponent, EventLayouts>>(MatDialogRef);
  private readonly transloco = inject(TranslocoService);
  protected readonly data = inject<EventTableNameDialogData>(MAT_DIALOG_DATA);

  protected readonly maxLength = eventTableNameMaxLength;
  protected readonly form = new FormGroup({
    name: new FormControl(this.data.table.name ?? '', { nonNullable: true }),
  });
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly traceId = signal<string | undefined>(undefined);

  protected submit(): void {
    if (this.saving()) return;

    const name = this.form.controls.name.value.trim() || null;
    if (name === this.data.table.name) {
      this.dialogRef.close();
      return;
    }

    this.errorMessage.set(null);
    this.setSaving(true);
    this.data
      .save(name)
      .pipe(
        finalize(() => this.setSaving(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (layouts) => this.dialogRef.close(layouts),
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
