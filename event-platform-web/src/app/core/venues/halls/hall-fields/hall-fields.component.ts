import { TextFieldModule } from '@angular/cdk/text-field';
import { NgTemplateOutlet } from '@angular/common';
import { Component, booleanAttribute, input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { TranslocoDirective } from '@jsverse/transloco';
import { HallDetailsForm } from '../hall-form';
import { hallLimits } from '../hall-rules';

// The descriptive fields of a hall inside a page's or dialog's form, which owns the group and saving.
// "stacked" puts labelled fields in the form's grid (create dialog); "rows" makes the host the settings
// rows of a surface body (.ep-setting-fields, the hall page).
@Component({
  selector: 'app-hall-fields',
  imports: [
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSlideToggleModule,
    NgTemplateOutlet,
    ReactiveFormsModule,
    TextFieldModule,
    TranslocoDirective,
  ],
  templateUrl: './hall-fields.component.html',
  host: {
    '[class.contents]': "layout() === 'stacked'",
    '[class.ep-setting-fields]': "layout() === 'rows'",
  },
})
export class HallFieldsComponent {
  readonly form = input.required<FormGroup<HallDetailsForm>>();
  readonly idPrefix = input.required<string>();
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly layout = input<'stacked' | 'rows'>('stacked');

  protected readonly limits = hallLimits;
}
