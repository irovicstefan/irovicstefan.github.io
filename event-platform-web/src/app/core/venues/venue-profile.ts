import { FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { emailAddress } from '../../shared/forms/email-address';

// The venue profile (plan 8.2 VEN-01), shared by the venue portal (owners maintain it), the admin
// portal and the event portal (organizers see where their event takes place). Contract of
// GET /api/venues/{id}/profile and GET /api/events/{id}/venue. Name and city are kept by the admin.
export interface VenueProfile {
  readonly id: string;
  readonly name: string;
  readonly city: string;
  readonly address: string | null;
  readonly phone: string | null;
  readonly email: string | null;
  readonly description: string | null;
  readonly arrivalInfo: string | null;
}

export type VenueProfileDetails = Omit<VenueProfile, 'id' | 'name' | 'city'>;
export type VenueProfileRequest = VenueProfileDetails;

// Same limits as the API (VenueOrganization.Max*Length).
export const venueProfileLimits = { address: 300, phone: 40, email: 254, description: 1000, arrivalInfo: 1000 } as const;

export type VenueProfileForm = ReturnType<typeof venueProfileControls>;

// The editable profile; every field is optional.
function venueProfileControls() {
  const text = (maxLength: number, extra: ValidatorFn[] = []) =>
    new FormControl('', { nonNullable: true, validators: [Validators.maxLength(maxLength), ...extra] });
  return {
    address: text(venueProfileLimits.address),
    phone: text(venueProfileLimits.phone),
    email: text(venueProfileLimits.email, [emailAddress]),
    description: text(venueProfileLimits.description),
    arrivalInfo: text(venueProfileLimits.arrivalInfo),
  };
}

// A page's form holds it as its own group (or nested), passed to app-venue-profile-fields.
export function venueProfileFormGroup() {
  return new FormGroup(venueProfileControls());
}

// The form value of a saved profile (missing text is an empty field).
export function venueProfileValue(profile: VenueProfileDetails): { [K in keyof VenueProfileDetails]: string } {
  return {
    address: profile.address ?? '',
    phone: profile.phone ?? '',
    email: profile.email ?? '',
    description: profile.description ?? '',
    arrivalInfo: profile.arrivalInfo ?? '',
  };
}

// Trimmed form values for the API; the API stores blank text as missing.
export function venueProfileRequest(value: { [K in keyof VenueProfileDetails]: string }): VenueProfileRequest {
  return {
    address: value.address.trim(),
    phone: value.phone.trim(),
    email: value.email.trim(),
    description: value.description.trim(),
    arrivalInfo: value.arrivalInfo.trim(),
  };
}
