import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

// Placeholder for a collection or section without content. Project the primary next step
// (e.g. an "Add guest" button) as content; it is rendered below the description.
@Component({
  selector: 'app-empty-state',
  imports: [MatIconModule],
  templateUrl: './empty-state.component.html',
  styleUrl: './empty-state.component.scss',
})
export class EmptyStateComponent {
  readonly title = input.required<string>();
  readonly description = input<string>();
  readonly icon = input<string>();
}
