import { AbstractControl, ValidationErrors } from '@angular/forms';

// Like Validators.required, but whitespace alone does not count as a value.
export function requiredText(control: AbstractControl<string>): ValidationErrors | null {
  return control.value.trim() ? null : { required: true };
}
