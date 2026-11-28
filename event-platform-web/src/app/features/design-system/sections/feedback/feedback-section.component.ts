import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { ConfirmationDialogService } from '../../../../shared/ui/confirmation-dialog/confirmation-dialog.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { NotificationService, NotificationTone } from '../../../../shared/ui/notification/notification.service';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';
import { DsExampleComponent } from '../../components/ds-example/ds-example.component';
import { DsSectionComponent } from '../../components/ds-section/ds-section.component';

type DialogKind = 'publish' | 'delete';

@Component({
  selector: 'app-feedback-section',
  imports: [
    DsExampleComponent,
    DsSectionComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatIconModule,
    StatusBadgeComponent,
    TranslocoDirective,
  ],
  templateUrl: './feedback-section.component.html',
})
export class FeedbackSectionComponent {
  private readonly confirmation = inject(ConfirmationDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly notifications = inject(NotificationService);
  private readonly transloco = inject(TranslocoService);

  protected readonly dialogResult = signal<boolean | null>(null);
  protected readonly notificationTones: readonly NotificationTone[] = ['success', 'info', 'warning', 'error'];

  protected openDialog(kind: DialogKind): void {
    this.confirmation
      .confirm({
        title: this.translate(`${kind}Title`),
        message: this.translate(`${kind}Message`),
        confirmLabel: this.translate(`${kind}Confirm`),
        tone: kind === 'delete' ? 'danger' : 'default',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((confirmed) => this.dialogResult.set(confirmed));
  }

  protected notify(tone: NotificationTone): void {
    this.notifications[tone](this.translate(`${tone}Message`));
  }

  private translate(key: string): string {
    return this.transloco.translate(`designSystem.feedback.${key}`);
  }
}
