import { Service, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoService } from '@jsverse/transloco';

export type NotificationTone = 'success' | 'info' | 'warning' | 'error';

// Short, non-blocking feedback after an action ("Changes saved."). Pass already translated text.
// Errors stay until dismissed and are announced assertively; other tones close after 5 seconds.
// Use app-error-state for failures that block a page, not a notification.
@Service()
export class NotificationService {
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);

  success(message: string): void {
    this.show(message, 'success');
  }

  info(message: string): void {
    this.show(message, 'info');
  }

  warning(message: string): void {
    this.show(message, 'warning');
  }

  error(message: string): void {
    this.show(message, 'error');
  }

  private show(message: string, tone: NotificationTone): void {
    this.snackBar.open(message, this.transloco.translate('common.close'), {
      panelClass: `ep-snackbar--${tone}`,
      duration: tone === 'error' ? undefined : 5000,
      politeness: tone === 'error' ? 'assertive' : 'polite',
    });
  }
}
