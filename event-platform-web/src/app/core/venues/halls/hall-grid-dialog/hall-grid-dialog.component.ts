import { Component, inject } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { TranslocoDirective } from '@jsverse/transloco';
import { gridSizeControl } from '../hall-form';
import { hallLimits } from '../hall-rules';

export interface HallGridDialogData {
  readonly columns: number;
  readonly rows: number;
  // The grid cannot shrink below the items on it.
  readonly minimum: { readonly columns: number; readonly rows: number };
}

export interface HallGridSize {
  readonly columns: number;
  readonly rows: number;
}

// Changes the grid size of the scheme draft; items stay where they are.
@Component({
  selector: 'app-hall-grid-dialog',
  imports: [MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule, TranslocoDirective],
  templateUrl: './hall-grid-dialog.component.html',
})
export class HallGridDialogComponent {
  private readonly dialogRef = inject<MatDialogRef<HallGridDialogComponent, HallGridSize>>(MatDialogRef);
  protected readonly data = inject<HallGridDialogData>(MAT_DIALOG_DATA);

  protected readonly limits = hallLimits;
  protected readonly form = new FormGroup({
    columns: gridSizeControl(this.data.columns, this.data.minimum.columns),
    rows: gridSizeControl(this.data.rows, this.data.minimum.rows),
  });

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.dialogRef.close(this.form.getRawValue());
  }
}
