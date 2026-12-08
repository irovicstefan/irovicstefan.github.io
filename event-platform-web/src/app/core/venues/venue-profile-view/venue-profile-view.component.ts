import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { TranslocoDirective } from '@jsverse/transloco';
import { VenueProfile } from '../venue-profile';

// The venue profile for reading (venue coordinators, organizers in the event portal). Missing fields
// say so instead of disappearing, so the reader knows the venue has not entered them yet.
@Component({
  selector: 'app-venue-profile-view',
  imports: [MatIconModule, TranslocoDirective],
  templateUrl: './venue-profile-view.component.html',
})
export class VenueProfileViewComponent {
  readonly profile = input.required<VenueProfile>();

  // A search link opens the address in the reader's map app; nothing is embedded or sent beforehand.
  protected readonly mapUrl = computed(() => {
    const { name, address, city } = this.profile();
    if (!address) return null;
    const query = [name, address, city].join(', ');
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  });
}
