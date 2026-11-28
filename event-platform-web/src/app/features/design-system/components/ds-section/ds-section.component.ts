import { Component, input } from '@angular/core';

let nextSectionId = 0;

// Card that frames one area of the design system page: heading, short guidance, examples.
@Component({
  selector: 'app-ds-section',
  templateUrl: './ds-section.component.html',
  styleUrl: './ds-section.component.scss',
})
export class DsSectionComponent {
  readonly heading = input.required<string>();
  readonly hint = input<string>();

  protected readonly headingId = `ds-section-${nextSectionId++}`;
}
