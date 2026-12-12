import { TextFieldModule } from '@angular/cdk/text-field';
import { Component, booleanAttribute, input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { TranslocoDirective } from '@jsverse/transloco';
import { VenueProfileForm, venueProfileLimits } from '../venue-profile';

// The fields of the venue profile as settings rows (.ep-setting-field) inside a page's form (venue
// portal, admin portal): the host is the list of rows, so a page puts it in a surface as its body and
// projects the rows that come first. The page owns the form group (built with venueProfileControls)
// and the save action.
@Component({
  selector: 'app-venue-profile-fields',
  imports: [MatFormFieldModule, MatInputModule, ReactiveFormsModule, TextFieldModule, TranslocoDirective],
  templateUrl: './venue-profile-fields.component.html',
  host: { class: 'ep-setting-fields' },
})
export class VenueProfileFieldsComponent {
  readonly form = input.required<FormGroup<VenueProfileForm>>();
  // Unique per page, for the label/input ids.
  readonly idPrefix = input.required<string>();
  readonly readonly = input(false, { transform: booleanAttribute });

  protected readonly limits = venueProfileLimits;
}
