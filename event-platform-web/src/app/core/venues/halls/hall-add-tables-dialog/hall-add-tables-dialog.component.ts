import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { TranslocoDirective } from '@jsverse/transloco';
import { firstFree, hallDefaultSizes, hallLimits, hallTableTypes, nextTableNumber } from '../hall-rules';
import { HallLayoutItem, HallTableType } from '../hall.types';

export interface HallAddTablesDialogData {
  readonly items: readonly HallLayoutItem[];
  readonly columns: number;
  readonly rows: number;
  // How many more items the scheme may hold.
  readonly remaining: number;
}

// Quick entry (plan 8.5): several tables of one kind and size at once, numbered on from the highest
// table number and placed on the first free cells. They are arranged by dragging afterwards.
@Component({
  selector: 'app-hall-add-tables-dialog',
  imports: [
    MatButtonModule,
    MatButtonToggleModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    TranslocoDirective,
  ],
  templateUrl: './hall-add-tables-dialog.component.html',
})
export class HallAddTablesDialogComponent {
  private readonly dialogRef = inject<MatDialogRef<HallAddTablesDialogComponent, readonly HallLayoutItem[]>>(MatDialogRef);
  protected readonly data = inject<HallAddTablesDialogData>(MAT_DIALOG_DATA);

  protected readonly limits = hallLimits;
  protected readonly types = hallTableTypes;
  protected readonly maxCount = Math.min(50, this.data.remaining);
  protected readonly form = new FormGroup({
    type: new FormControl<HallTableType>('roundTable', { nonNullable: true }),
    orientation: new FormControl<'horizontal' | 'vertical'>('horizontal', { nonNullable: true }),
    count: new FormControl(Math.min(10, this.maxCount), {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(this.maxCount)],
    }),
    maxSeats: new FormControl(10, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(hallLimits.maxSeats)],
    }),
    firstNumber: new FormControl(nextTableNumber(this.data.items), {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
  });
  private readonly type = toSignal(this.form.controls.type.valueChanges, { initialValue: this.form.controls.type.value });
  protected readonly isLong = computed(() => this.type() === 'longTable');
  protected readonly noRoom = signal(false);

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const { type, orientation, count, maxSeats, firstNumber } = this.form.getRawValue();
    const base = hallDefaultSizes[type];
    const size = type === 'longTable' && orientation === 'vertical' ? { width: base.height, height: base.width } : base;
    const taken = [...this.data.items];
    const added: HallLayoutItem[] = [];
    const labels = new Set(this.data.items.map(({ label }) => label?.toLocaleLowerCase()));
    let number = firstNumber;
    for (let index = 0; index < count; index++) {
      const place = firstFree(size, taken, this.data.columns, this.data.rows);
      if (!place) {
        this.noRoom.set(true);
        return;
      }
      while (labels.has(String(number))) number++;
      const table: HallLayoutItem = { id: null, type, label: String(number++), ...place, ...size, maxSeats, isSpecial: false };
      taken.push(table);
      added.push(table);
    }
    this.dialogRef.close(added);
  }
}
