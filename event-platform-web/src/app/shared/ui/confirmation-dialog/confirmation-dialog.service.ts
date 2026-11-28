import { Service, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable, map } from 'rxjs';
import { ConfirmationDialogComponent, ConfirmationDialogData, ConfirmationDialogInput } from './confirmation-dialog.component';

let nextDialogId = 0;

// Asks the user to confirm an action. Emits `true` only when the action was confirmed;
// cancel, Escape and a backdrop click all emit `false`.
//
//   this.confirmation.confirm({ title, message, confirmLabel, tone: 'danger' })
//     .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
//     .subscribe(() => this.deleteGuest());
@Service()
export class ConfirmationDialogService {
  private readonly dialog = inject(MatDialog);

  confirm(data: ConfirmationDialogData): Observable<boolean> {
    // The message describes the alert dialog for screen readers (the title already labels it).
    const messageId = `ep-confirmation-message-${nextDialogId++}`;

    return this.dialog
      .open<ConfirmationDialogComponent, ConfirmationDialogInput, boolean>(ConfirmationDialogComponent, {
        data: { ...data, messageId },
        width: '28rem',
        maxWidth: 'calc(100vw - 2rem)',
        role: 'alertdialog',
        ariaDescribedBy: messageId,
      })
      .afterClosed()
      .pipe(map((confirmed) => confirmed === true));
  }
}
