import { FormControl, FormGroup, Validators } from '@angular/forms';
import { requiredText } from '../../../shared/forms/required-text';
import { hallLimits } from './hall-rules';
import { HallDetail, HallDetailsRequest } from './hall.types';

export type HallDetailsForm = ReturnType<typeof hallDetailsControls>;

function hallDetailsControls() {
  return {
    name: new FormControl('', { nonNullable: true, validators: [requiredText, Validators.maxLength(hallLimits.name)] }),
    level: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(hallLimits.level)] }),
    isStepFree: new FormControl(false, { nonNullable: true }),
    notes: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(hallLimits.notes)] }),
  };
}

// Name, level, step-free access and notes of a hall (create dialog, hall page).
export function hallDetailsFormGroup() {
  return new FormGroup(hallDetailsControls());
}

export function hallDetailsValue(hall: HallDetail): HallDetailsRequest {
  return { name: hall.name, level: hall.level ?? '', isStepFree: hall.isStepFree, notes: hall.notes ?? '' };
}

export function hallDetailsRequest(value: HallDetailsRequest): HallDetailsRequest {
  return { name: value.name.trim(), level: value.level.trim(), isStepFree: value.isStepFree, notes: value.notes.trim() };
}

export function gridSizeControl(value: number, min: number = hallLimits.minGrid) {
  return new FormControl(value, {
    nonNullable: true,
    validators: [Validators.required, Validators.min(min), Validators.max(hallLimits.maxGrid)],
  });
}
