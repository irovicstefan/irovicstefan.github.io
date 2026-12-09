import { AbstractControl, ValidationErrors } from '@angular/forms';

// The longest address the API accepts (RFC 5321).
export const emailAddressMaxLength = 254;
const localPartMaxLength = 64;

// Same pattern as the API (EmailAddresses.IsValid): dot-separated atoms before the "@", then labels of
// letters, digits and inner hyphens, the last one starting with a letter.
const addressPattern =
  /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?\.)+\p{L}(?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?$/iu;

// The address rules of the API, so a typo such as a trailing dot or ".." is caught in the form, not
// by the mail service. Surrounding whitespace is ignored, as the API trims it. An empty value is left
// to `requiredText` / `Validators.required`.
export function emailAddress(control: AbstractControl<string>): ValidationErrors | null {
  const value = control.value.trim();
  if (!value) return null;

  const at = value.lastIndexOf('@');
  const valid = value.length <= emailAddressMaxLength && at > 0 && at <= localPartMaxLength && addressPattern.test(value);
  return valid ? null : { email: true };
}
