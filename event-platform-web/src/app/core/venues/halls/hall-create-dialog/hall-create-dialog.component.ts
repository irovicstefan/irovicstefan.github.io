import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Observable, finalize } from 'rxjs';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { gridSizeControl, hallDetailsFormGroup, hallDetailsRequest } from '../hall-form';
import { HallFieldsComponent } from '../hall-fields/hall-fields.component';
import { hallLimits } from '../hall-rules';
import { CreateHallRequest, HallDetail } from '../hall.types';

export interface HallCreateDialogData {
  readonly create: (request: CreateHallRequest) => Observable<HallDetail>;
}

// A new hall with an empty grid; closes with the created hall, whose scheme is drawn next.
@Component({
  selector: 'app-hall-create-dialog',
  imports: [
    ErrorStateComponent,
    HallFieldsComponent,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule,
    TranslocoDirective,
  ],
  templateUrl: './hall-create-dialog.component.html',
})
export class HallCreateDialogComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject<MatDialogRef<HallCreateDialogComponent, HallDetail>>(MatDialogRef);
  private readonly transloco = inject(TranslocoService);
  private readonly data = inject<HallCreateDialogData>(MAT_DIALOG_DATA);

  protected readonly limits = hallLimits;
  protected readonly form = new FormGroup({
    details: hallDetailsFormGroup(),
    columns: gridSizeControl(hallLimits.defaultColumns),
    rows: gridSizeControl(hallLimits.defaultRows),
  });
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly traceId = signal<string | undefined>(undefined);

  protected submit(): void {
    if (this.saving()) return;

    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const { details, columns, rows } = this.form.getRawValue();
    this.errorMessage.set(null);
    this.setSaving(true);
    this.data
      .create({ ...hallDetailsRequest(details), columns, rows })
      .pipe(
        finalize(() => this.setSaving(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (hall) => this.dialogRef.close(hall),
        error: (error: unknown) => {
          const problem: { detail?: string; traceId?: string } | null = error instanceof HttpErrorResponse ? error.error : null;
          this.errorMessage.set(problem?.detail || this.transloco.translate('navigationError.genericDescription'));
          this.traceId.set(problem?.traceId);
        },
      });
  }

  private setSaving(saving: boolean): void {
    this.saving.set(saving);
    this.dialogRef.disableClose = saving;
  }
}
