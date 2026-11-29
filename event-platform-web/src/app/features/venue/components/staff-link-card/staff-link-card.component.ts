import { Clipboard } from '@angular/cdk/clipboard';
import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { StaffRole, prototypeStaffPin } from '../../../../core/prototype/prototype-data';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';

// One staff access link (reception or kitchen) for an activated event: create, copy, open, revoke.
// The coordinator tells the PIN in person, so a forwarded link alone is not enough.
// Prototype: the token and PIN are fixed sample values; the API will issue random ones.
@Component({
  selector: 'app-staff-link-card',
  imports: [MatButtonModule, MatIconModule, RouterLink, TranslocoDirective],
  templateUrl: './staff-link-card.component.html',
  styleUrl: './staff-link-card.component.scss',
})
export class StaffLinkCardComponent {
  private readonly clipboard = inject(Clipboard);
  private readonly document = inject(DOCUMENT);
  private readonly notifications = inject(NotificationService);
  private readonly transloco = inject(TranslocoService);

  readonly role = input.required<StaffRole>();
  readonly token = input.required<string>();
  readonly validUntil = input.required<string>();

  protected readonly pin = prototypeStaffPin;
  protected readonly created = signal(false);
  protected readonly path = computed(() => `/s/${this.token()}`);
  protected readonly url = computed(() => `${this.document.location.origin}${this.path()}`);
  protected readonly icon = computed(() => (this.role() === 'reception' ? 'how_to_reg' : 'restaurant'));

  protected copy(): void {
    this.clipboard.copy(this.url());
    this.notifications.success(this.transloco.translate('venuePortal.event.copied'));
  }

  protected revoke(): void {
    this.created.set(false);
    this.notifications.info(this.transloco.translate('venuePortal.event.revoked'));
  }
}
