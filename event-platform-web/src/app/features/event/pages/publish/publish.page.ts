import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { timer } from 'rxjs';
import { exampleGuestPageUrl } from '../../../../core/config/prototype-links';
import { LanguageService } from '../../../../core/i18n/language.service';
import { isPrototypeEvent } from '../../../../core/prototype/prototype-data';
import { PrototypeEventService } from '../../../../core/prototype/prototype-event.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';

const eventPrice = 2990;

// Activation is the paywall: one payment per event unlocks the venue's guest list and seating,
// reception and kitchen access, exports and the guest page (plan 8.11, 15.1).
// Prototype: activation is a button; the real flow goes through a payment provider.
@Component({
  selector: 'app-publish-page',
  imports: [
    EmptyStateComponent,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    RouterLink,
    StatusBadgeComponent,
    TranslocoDirective,
  ],
  templateUrl: './publish.page.html',
  styleUrl: './publish.page.scss',
})
export class PublishPage {
  private readonly destroyRef = inject(DestroyRef);
  private readonly language = inject(LanguageService);
  private readonly notifications = inject(NotificationService);
  private readonly prototype = inject(PrototypeEventService);
  private readonly transloco = inject(TranslocoService);

  // Bound from the portal route.
  readonly eventId = input.required<string>();

  protected readonly isDemo = computed(() => isPrototypeEvent(this.eventId()));
  protected readonly exampleGuestPageUrl = exampleGuestPageUrl;
  protected readonly paid = computed(() => this.prototype.isPaid(this.eventId()));
  protected readonly activating = signal(false);
  protected readonly priceLabel = computed(() =>
    new Intl.NumberFormat(this.language.active(), { style: 'currency', currency: 'RSD', maximumFractionDigits: 0 }).format(eventPrice),
  );
  protected readonly unlocks = [
    { icon: 'storefront', key: 'eventPortal.publish.unlockVenue' },
    { icon: 'how_to_reg', key: 'eventPortal.publish.unlockReception' },
    { icon: 'restaurant', key: 'eventPortal.publish.unlockKitchen' },
    { icon: 'download', key: 'eventPortal.publish.unlockExport' },
    { icon: 'qr_code_2', key: 'eventPortal.publish.unlockGuests' },
  ] as const;

  protected activate(): void {
    if (!this.isDemo() || this.activating()) {
      return;
    }
    this.activating.set(true);
    const eventId = this.eventId();
    timer(800)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.prototype.setPaid(eventId, true);
        this.activating.set(false);
        this.notifications.success(this.transloco.translate('eventPortal.publish.activated'));
      });
  }

  protected reset(): void {
    if (this.isDemo()) {
      this.prototype.setPaid(this.eventId(), false);
    }
  }
}
