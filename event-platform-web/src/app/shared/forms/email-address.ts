import { AbstractControl, ValidationErrors } from '@angular/forms';

// The longest address the API accepts (RFC 5321).
export const emailAddressMaxLength = 254;

// The address rules of the API (EmailAddresses.TryNormalize): one "@", a dot in the domain, no spaces.
// Surrounding whitespace is ignored, as the API trims it. An empty value is left to `requiredText`.
export function emailAddress(control: AbstractControl<string>): ValidationErrors | null {
  const value = control.value.trim();
  if (!value) return null;

  const at = value.lastIndexOf('@');
  const valid =
    value.length <= emailAddressMaxLength &&
    !/\s/.test(value) &&
    at > 0 &&
    at === value.indexOf('@') &&
    at < value.length - 1 &&
    value.slice(at + 1).includes('.');
  return valid ? null : { email: true };
}
