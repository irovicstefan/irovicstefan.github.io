import { Component, input } from '@angular/core';

// One labeled example inside a design system section.
@Component({
  selector: 'app-ds-example',
  templateUrl: './ds-example.component.html',
  styleUrl: './ds-example.component.scss',
})
export class DsExampleComponent {
  readonly label = input.required<string>();
}
