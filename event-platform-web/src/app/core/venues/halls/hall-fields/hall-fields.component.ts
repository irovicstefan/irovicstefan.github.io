import { TextFieldModule } from '@angular/cdk/text-field';
import { Component, booleanAttribute, input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { TranslocoDirective } from '@jsverse/transloco';
import { HallDetailsForm } from '../hall-form';
import { hallLimits } from '../hall-rules';

// The descriptive fields of a hall inside a page's or dialog's form, which owns the group and saving.
@Component({
  selector: 'app-hall-fields',
  imports: [MatCheckboxModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule, TextFieldModule, TranslocoDirective],
  templateUrl: './hall-fields.component.html',
  host: { class: 'contents' },
})
export class HallFieldsComponent {
  readonly form = input.required<FormGroup<HallDetailsForm>>();
  readonly idPrefix = input.required<string>();
  readonly readonly = input(false, { transform: booleanAttribute });

  protected readonly limits = hallLimits;
}
