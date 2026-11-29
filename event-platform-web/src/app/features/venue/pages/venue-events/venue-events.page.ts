import { Component, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { LanguageService } from '../../../../core/i18n/language.service';
import { prototypeEvents } from '../../../../core/prototype/prototype-data';
import { PrototypeEventService } from '../../../../core/prototype/prototype-event.service';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';

// Events linked to the venue, with their activation status. Prototype data until the API exists.
@Component({
  selector: 'app-venue-events-page',
  imports: [MatIconModule, RouterLink, StatusBadgeComponent, TranslocoDirective],
  templateUrl: './venue-events.page.html',
})
export class VenueEventsPage {
  private readonly language = inject(LanguageService);
  private readonly prototype = inject(PrototypeEventService);

  protected readonly events = computed(() => {
    const format = new Intl.DateTimeFormat(this.language.active(), { dateStyle: 'long' });
    return prototypeEvents.map((event) => ({
      ...event,
      dateLabel: format.format(new Date(event.date)),
      paid: this.prototype.isPaid(event.id),
    }));
  });
}
