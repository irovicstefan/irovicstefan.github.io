import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { ConfirmationDialogService } from '../../shared/ui/confirmation-dialog/confirmation-dialog.service';

// A routed page with edits that are kept only in the browser until saved (e.g. a hall scheme).
export interface UnsavedChanges {
  hasUnsavedChanges(): boolean;
}

// Asks before leaving such a page inside the app. Closing or reloading the tab is covered by the
// page's own `beforeunload` handler, which the browser shows with its own text.
export const confirmLeavingUnsaved: CanDeactivateFn<UnsavedChanges> = (page) => {
  if (!page.hasUnsavedChanges()) return true;

  const transloco = inject(TranslocoService);
  return inject(ConfirmationDialogService).confirm({
    title: transloco.translate('common.unsavedChanges.title'),
    message: transloco.translate('common.unsavedChanges.message'),
    confirmLabel: transloco.translate('common.unsavedChanges.confirm'),
    tone: 'danger',
  });
};
