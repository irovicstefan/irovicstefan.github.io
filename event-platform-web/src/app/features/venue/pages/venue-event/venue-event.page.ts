import { Component, computed, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { LanguageService } from '../../../../core/i18n/language.service';
import {
  PrototypeMeal,
  StaffRole,
  isPrototypeEvent,
  prototypeEvent,
  prototypeGuests,
  prototypeMeals,
  prototypeStaffLinks,
} from '../../../../core/prototype/prototype-data';
import { PrototypeEventService } from '../../../../core/prototype/prototype-event.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';
import { StaffLinkCardComponent } from '../../components/staff-link-card/staff-link-card.component';

interface TableRow {
  readonly number: number;
  readonly guests: readonly string[];
  readonly meals: readonly { readonly meal: PrototypeMeal; readonly count: number }[];
}

// The venue's view of one event. Before activation (organizer payment) it shows only the basics
// and counts; the guest list, seating, exports and staff access unlock after activation (plan 15.1).
@Component({
  selector: 'app-venue-event-page',
  imports: [
    EmptyStateComponent,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    RouterLink,
    StaffLinkCardComponent,
    StatusBadgeComponent,
    TranslocoDirective,
  ],
  templateUrl: './venue-event.page.html',
  styleUrl: './venue-event.page.scss',
})
export class VenueEventPage {
  private readonly language = inject(LanguageService);
  private readonly notifications = inject(NotificationService);
  private readonly prototype = inject(PrototypeEventService);
  private readonly transloco = inject(TranslocoService);

  // Bound from the route.
  readonly eventId = input.required<string>();
  readonly venueId = input.required<string>();

  protected readonly isDemo = computed(() => this.venueId() === 'demo' && isPrototypeEvent(this.eventId()));
  protected readonly columns = ['table', 'guests', 'meals'];
  protected readonly event = computed(() => prototypeEvent(this.eventId()));
  protected readonly paid = computed(() => this.prototype.isPaid(this.eventId()));
  protected readonly guestCount = computed(() => prototypeGuests(this.eventId()).length);

  private readonly dateFormat = computed(() => new Intl.DateTimeFormat(this.language.active(), { dateStyle: 'long' }));
  protected readonly dateLabel = computed(() => this.dateFormat().format(new Date(this.event().date)));
  // Staff links stay valid until the day after the event.
  protected readonly validUntil = computed(() => {
    const date = new Date(this.event().date);
    date.setDate(date.getDate() + 1);
    return this.dateFormat().format(date);
  });

  protected readonly tables = computed<readonly TableRow[]>(() => {
    const guests = prototypeGuests(this.eventId());
    const numbers = [...new Set(guests.map(({ table }) => table))].sort((a, b) => a - b);
    return numbers.map((number) => {
      const atTable = guests.filter(({ table }) => table === number);
      return {
        number,
        guests: atTable.map(({ name }) => name),
        meals: prototypeMeals
          .map((meal) => ({ meal, count: atTable.filter((guest) => guest.meal === meal).length }))
          .filter(({ count }) => count > 0),
      };
    });
  });

  protected readonly staffLinks = computed(() =>
    Object.entries(prototypeStaffLinks)
      .filter(([, link]) => link.eventId === this.eventId())
      .map(([token, link]) => ({ token, role: link.role as StaffRole })),
  );

  protected remind(): void {
    this.notifications.info(this.transloco.translate('venuePortal.event.reminded'));
  }

  protected export(): void {
    this.notifications.info(this.transloco.translate('venuePortal.event.exportPrototype'));
  }
}
