import { Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { TranslocoDirective } from '@jsverse/transloco';
import { requiredText } from '../../../../shared/forms/required-text';
import {
  HallCell,
  hallLandmarkTypes,
  hallLimits,
  hallTableTypes,
  isFree,
  isHallTable,
  keepsSquare,
  requiresHallLabel,
} from '../hall-rules';
import { HallItemType, HallLayoutItem } from '../hall.types';

export interface HallItemDialogData {
  readonly item: HallLayoutItem;
  // Every other item, which this one must not cover.
  readonly others: readonly HallCell[];
  // Labels of the other tables; a table label is unique in the hall.
  readonly otherTableLabels: readonly string[];
  readonly columns: number;
  readonly rows: number;
  // Seats taken by the guests seated at an event's table; the most seats do not go lower.
  readonly minSeats?: number;
  // A new item that is named before it is placed ("other"), rather than an item on the scheme.
  readonly adding?: boolean;
}

// Edits one table or landmark: its kind, label, seats and its place on the grid. This is also the
// keyboard way to position an item (column and row instead of dragging), and where a new "other"
// landmark gets its name. Closes with the item.
@Component({
  selector: 'app-hall-item-dialog',
  imports: [
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    TranslocoDirective,
  ],
  templateUrl: './hall-item-dialog.component.html',
})
export class HallItemDialogComponent {
  private readonly dialogRef = inject<MatDialogRef<HallItemDialogComponent, HallLayoutItem>>(MatDialogRef);
  protected readonly data = inject<HallItemDialogData>(MAT_DIALOG_DATA);

  protected readonly limits = hallLimits;
  protected readonly isTable = isHallTable(this.data.item.type);
  // A table stays a table and a landmark a landmark; the kind within them may change.
  protected readonly types: readonly HallItemType[] = this.isTable ? hallTableTypes : hallLandmarkTypes;
  private readonly takenLabels = new Set(this.data.otherTableLabels.map((label) => label.trim().toLocaleLowerCase()));
  private readonly uniqueLabel = (control: AbstractControl<string>): ValidationErrors | null =>
    this.isTable && this.takenLabels.has(control.value.trim().toLocaleLowerCase()) ? { taken: true } : null;
  // Follows the kind: a landmark becomes "other" in this dialog, and then needs its name.
  private readonly labelWhenRequired = (control: AbstractControl<string>): ValidationErrors | null =>
    requiresHallLabel(this.form?.controls.type.value ?? this.data.item.type) ? requiredText(control) : null;
  private readonly maxSize = (axis: number) => (this.isTable ? Math.min(hallLimits.maxTableSize, axis) : axis);
  protected readonly maxWidth = this.maxSize(this.data.columns);
  protected readonly maxHeight = this.maxSize(this.data.rows);
  protected readonly minSeats = Math.max(1, this.data.minSeats ?? 0);

  protected readonly form = new FormGroup({
    type: new FormControl(this.data.item.type, { nonNullable: true }),
    label: new FormControl(this.data.item.label ?? '', {
      nonNullable: true,
      validators: [Validators.maxLength(hallLimits.label), this.labelWhenRequired, this.uniqueLabel],
    }),
    maxSeats: new FormControl(this.data.item.maxSeats ?? 10, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(this.minSeats), Validators.max(hallLimits.maxSeats)],
    }),
    isSpecial: new FormControl(this.data.item.isSpecial, { nonNullable: true }),
    // Shown from 1, stored from 0.
    column: new FormControl(this.data.item.x + 1, { nonNullable: true, validators: [Validators.required, Validators.min(1)] }),
    row: new FormControl(this.data.item.y + 1, { nonNullable: true, validators: [Validators.required, Validators.min(1)] }),
    width: new FormControl(this.data.item.width, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(this.maxWidth)],
    }),
    height: new FormControl(this.data.item.height, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(this.maxHeight)],
    }),
  });

  private readonly value = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  protected readonly type = computed(() => this.value().type ?? this.data.item.type);
  protected readonly square = computed(() => keepsSquare(this.type()));
  protected readonly labelRequired = computed(() => requiresHallLabel(this.type()));
  // Inside the grid and on free cells.
  protected readonly placeFree = computed(() => isFree(this.cell(), this.data.others, this.data.columns, this.data.rows));

  constructor() {
    this.form.controls.type.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.form.controls.label.updateValueAndValidity());
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || !this.placeFree()) return;

    const { type, label, maxSeats, isSpecial } = this.form.getRawValue();
    this.dialogRef.close({
      ...this.data.item,
      ...this.cell(),
      type,
      label: label.trim() || null,
      maxSeats: this.isTable ? maxSeats : null,
      isSpecial: this.isTable && isSpecial,
    });
  }

  private cell(): HallCell {
    const { type, column, row, width, height } = { ...this.form.getRawValue(), ...this.value() };
    const size = Math.max(1, width ?? 1);
    return {
      x: (column ?? 1) - 1,
      y: (row ?? 1) - 1,
      width: size,
      height: keepsSquare(type ?? this.data.item.type) ? size : Math.max(1, height ?? 1),
    };
  }
}
