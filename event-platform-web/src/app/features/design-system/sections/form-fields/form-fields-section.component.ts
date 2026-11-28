import { TextFieldModule } from '@angular/cdk/text-field';
import { Component, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTimepickerModule } from '@angular/material/timepicker';
import { TranslocoDirective } from '@jsverse/transloco';
import { matchesSearch } from '../../../../shared/text/search-text';
import { DsSectionComponent } from '../../components/ds-section/ds-section.component';

const venueNoteMaxLength = 200;

@Component({
  selector: 'app-form-fields-section',
  imports: [
    DsSectionComponent,
    MatAutocompleteModule,
    MatButtonModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatTimepickerModule,
    ReactiveFormsModule,
    TextFieldModule,
    TranslocoDirective,
  ],
  templateUrl: './form-fields-section.component.html',
})
export class FormFieldsSectionComponent {
  protected readonly venueNoteMaxLength = venueNoteMaxLength;
  protected readonly meals = ['standard', 'vegetarian', 'vegan', 'child'] as const;
  // Sample user data: group names are entered by organizers and are not translated.
  private readonly groups = ['Porodica', 'Prijatelji', 'Kolege', 'Komšije', 'Kumovi'];

  protected readonly form = new FormGroup({
    guestName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    venueNote: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(venueNoteMaxLength)] }),
    meal: new FormControl<string | null>(null),
    group: new FormControl('', { nonNullable: true }),
    eventDate: new FormControl<Date | null>(null),
    startTime: new FormControl<Date | null>(null),
    venueManaged: new FormControl({ value: '', disabled: true }, { nonNullable: true }),
  });

  private readonly groupQuery = toSignal(this.form.controls.group.valueChanges, { initialValue: '' });
  protected readonly filteredGroups = computed(() => this.groups.filter((group) => matchesSearch(this.groupQuery(), group)));
}
