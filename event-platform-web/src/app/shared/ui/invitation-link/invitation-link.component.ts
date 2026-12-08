import { Clipboard } from '@angular/cdk/clipboard';
import { Component, DestroyRef, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { filter } from 'rxjs';
import { ConfirmationDialogService } from '../confirmation-dialog/confirmation-dialog.service';
import { NotificationService } from '../notification/notification.service';

export interface IssuedInvitationLink {
  readonly url: string;
  readonly expiresAtUtc: string;
}

let nextId = 0;

// A single-use invitation link right after it was issued, for copying, e.g. to send it by message as
// well as by email. The server stores only a hash, so this is the only time the link is shown;
// afterwards the team table lists the invitation as pending. Revoking is confirmed here; the parent
// performs the request.
@Component({
  selector: 'app-invitation-link',
  imports: [MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, MatProgressSpinnerModule, TranslocoDirective],
  templateUrl: './invitation-link.component.html',
})
export class InvitationLinkComponent {
  private readonly clipboard = inject(Clipboard);
  private readonly confirmation = inject(ConfirmationDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly notifications = inject(NotificationService);
  private readonly transloco = inject(TranslocoService);

  readonly link = input.required<IssuedInvitationLink>();
  readonly canRevoke = input(false, { transform: booleanAttribute });
  readonly revoking = input(false, { transform: booleanAttribute });
  readonly revoke = output<void>();

  protected readonly inputId = `ep-invitation-link-${nextId++}`;
  private readonly language = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });
  protected readonly expiresLabel = computed(() =>
    new Intl.DateTimeFormat(this.language(), { dateStyle: 'long' }).format(new Date(this.link().expiresAtUtc)),
  );

  protected copy(): void {
    if (this.clipboard.copy(this.link().url)) {
      this.notifications.success(this.transloco.translate('common.invitationLink.copied'));
    } else {
      this.notifications.error(this.transloco.translate('common.invitationLink.copyFailed'));
    }
  }

  protected requestRevoke(): void {
    if (this.revoking()) return;

    const t = (key: string) => this.transloco.translate(`common.invitationLink.${key}`);
    this.confirmation
      .confirm({ title: t('revokeTitle'), message: t('revokeMessage'), confirmLabel: t('revokeConfirm'), tone: 'danger' })
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.revoke.emit());
  }
}
