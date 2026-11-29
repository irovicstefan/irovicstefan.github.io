import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { LanguageService } from '../../../../core/i18n/language.service';
import { prototypeEvents } from '../../../../core/prototype/prototype-data';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';

// Signed-in start page: every event and venue the user has a role in (plan 5.1: one person can be
// an event owner and a venue coordinator at the same time). Prototype data until the API exists.
@Component({
  selector: 'app-my-events-page',
  imports: [MatButtonModule, MatIconModule, RouterLink, StatusBadgeComponent, TranslocoDirective],
  templateUrl: './my-events.page.html',
})
export class MyEventsPage {
  private readonly language = inject(LanguageService);

  // Prototype data: the user's role per event; names come from the shared sample events.
  private readonly roles: Readonly<Record<string, 'owner' | 'editor'>> = { demo: 'owner', 'demo-krstenje': 'editor' };
  private readonly events = prototypeEvents.map((event) => ({ ...event, role: this.roles[event.id] ?? 'editor' }));
  protected readonly venues = [{ id: 'demo', name: 'Restoran Lipa', city: 'Beograd', role: 'coordinator' }] as const;

  protected readonly eventRows = computed(() => {
    const format = new Intl.DateTimeFormat(this.language.active(), { dateStyle: 'long' });
    return this.events.map((event) => ({ ...event, dateLabel: format.format(new Date(event.date)) }));
  });
}
