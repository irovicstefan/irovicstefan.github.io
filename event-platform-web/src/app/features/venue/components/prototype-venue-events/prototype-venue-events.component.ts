import { Component, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { LanguageService } from '../../../../core/i18n/language.service';
import { prototypeEvents } from '../../../../core/prototype/prototype-data';
import { PrototypeEventService } from '../../../../core/prototype/prototype-event.service';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';

// Prototype only: the events of the example venue ("demo"), each opening its prototype detail.
@Component({
  selector: 'app-prototype-venue-events',
  imports: [MatIconModule, RouterLink, StatusBadgeComponent, TranslocoDirective],
  templateUrl: './prototype-venue-events.component.html',
})
export class PrototypeVenueEventsComponent {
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
