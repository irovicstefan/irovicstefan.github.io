import { AbstractControl, ValidationErrors } from '@angular/forms';

// Same limits as the API (VenueOrganization.MaxNameLength / MaxCityLength).
export const venueNameMaxLength = 200;
export const venueCityMaxLength = 120;

export function requiredText(control: AbstractControl<string>): ValidationErrors | null {
  return control.value.trim() ? null : { required: true };
}
