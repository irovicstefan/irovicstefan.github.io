import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { TranslocoDirective } from '@jsverse/transloco';

export interface ConfirmationDialogData {
  readonly title: string;
  readonly message: string;
  // Name the action ("Delete guest"), not a generic "OK".
  readonly confirmLabel: string;
  readonly tone?: 'default' | 'danger';
}

// Open through ConfirmationDialogService instead of MatDialog directly.
@Component({
  selector: 'app-confirmation-dialog',
  imports: [MatButtonModule, MatDialogModule, TranslocoDirective],
  templateUrl: './confirmation-dialog.component.html',
})
export class ConfirmationDialogComponent {
  protected readonly data = inject<ConfirmationDialogData>(MAT_DIALOG_DATA);
}
