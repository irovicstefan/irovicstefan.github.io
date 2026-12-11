import { Component, booleanAttribute, DestroyRef, inject, input, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { filter } from 'rxjs';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { problemMessage } from '../../../http/problem-message';
import { EventHallDialogComponent, EventHallDialogData, EventHallDialogResult } from '../event-hall-dialog/event-hall-dialog.component';
import { EventLayoutClient, EventLayoutSummary } from '../event-layout.types';

// The hall of an event on its venue and admin pages: the hall with its tables and seats in use, a
// link to the layout, or, before the choice, the hall to choose (owners and the admin). Texts: scope
// "eventLayout".
@Component({
  selector: 'app-event-hall-section',
  imports: [MatButtonModule, MatIconModule, RouterLink, TranslocoDirective],
  templateUrl: './event-hall-section.component.html',
})
export class EventHallSectionComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);
  private readonly transloco = inject(TranslocoService);

  readonly layout = input.required<EventLayoutSummary | null>();
  readonly client = input.required<EventLayoutClient>();
  readonly canManage = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  // Router commands of the layout page.
  readonly layoutLink = input.required<readonly unknown[]>();
  // The event's hall was chosen here, or meanwhile by someone else: the page loads the event again.
  readonly changed = output<void>();

  protected chooseHall(): void {
    if (this.disabled()) return;

    this.dialog
      .open<EventHallDialogComponent, EventHallDialogData, EventHallDialogResult>(EventHallDialogComponent, {
        data: { client: this.client(), current: null },
        width: '32rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if ('changedMeanwhile' in result) {
          this.notification.error(problemMessage(result.changedMeanwhile, this.transloco));
        } else {
          this.notification.success(this.transloco.translate('eventLayout.copied', { name: result.layout.hall.name }));
        }
        this.changed.emit();
      });
  }
}
