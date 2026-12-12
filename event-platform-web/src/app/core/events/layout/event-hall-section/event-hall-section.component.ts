import { Component, booleanAttribute, DestroyRef, ElementRef, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { filter, finalize, switchMap } from 'rxjs';
import { ConfirmationDialogService } from '../../../../shared/ui/confirmation-dialog/confirmation-dialog.service';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { getApiProblemDetails } from '../../../http/api-problem-details';
import { problemMessage } from '../../../http/problem-message';
import { EventHallDialogComponent, EventHallDialogData, EventHallDialogResult } from '../event-hall-dialog/event-hall-dialog.component';
import { EventHallSummary, EventLayoutClient } from '../event-layout.types';

// The halls of an event on its venue and admin pages (plan 8.5): each hall with its tables and seats in
// use links to its layout. Owners and the admin add halls of the venue (e.g. both floors) and remove
// them from the event (⋮ menu, with confirmation) while no guest is seated in them (plan 8.5). Texts: scope "eventLayout".
@Component({
  selector: 'app-event-hall-section',
  imports: [MatButtonModule, MatIconModule, MatMenuModule, MatProgressSpinnerModule, RouterLink, TranslocoDirective],
  templateUrl: './event-hall-section.component.html',
})
export class EventHallSectionComponent {
  private readonly confirmation = inject(ConfirmationDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);
  private readonly transloco = inject(TranslocoService);

  readonly halls = input.required<readonly EventHallSummary[]>();
  readonly client = input.required<EventLayoutClient>();
  readonly canManage = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  // Router commands of the layout pages; the layout id is appended.
  readonly layoutsLink = input.required<readonly unknown[]>();
  // A hall was added or removed here, or meanwhile by someone else: the page loads the event again.
  readonly changed = output<void>();

  private readonly addButton = viewChild('addButton', { read: ElementRef<HTMLButtonElement> });

  // The layout being removed.
  protected readonly removing = signal<string | null>(null);
  protected readonly busy = computed(() => this.disabled() || this.removing() !== null);

  protected layoutLink(hall: EventHallSummary): readonly unknown[] {
    return [...this.layoutsLink(), hall.layoutId];
  }

  protected addHall(): void {
    if (this.busy()) return;

    this.dialog
      .open<EventHallDialogComponent, EventHallDialogData, EventHallDialogResult>(EventHallDialogComponent, {
        data: { client: this.client(), addedHallIds: this.halls().map(({ hallId }) => hallId) },
        width: '32rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if ('changedMeanwhile' in result) {
          this.notification.error(problemMessage(result.changedMeanwhile, this.transloco));
        } else {
          this.notification.success(this.transloco.translate('eventLayout.added', { name: result.hallName }));
        }
        this.changed.emit();
      });
  }

  protected remove(hall: EventHallSummary): void {
    if (this.busy() || hall.hasGuests) return;

    const params = { name: hall.hallName };
    this.confirmation
      .confirm({
        title: this.transloco.translate('eventLayout.remove.title', params),
        message: this.transloco.translate('eventLayout.remove.message', params),
        confirmLabel: this.transloco.translate('eventLayout.remove.action'),
        tone: 'danger',
      })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.removing.set(hall.layoutId);
          return this.client()
            .remove(hall.layoutId)
            .pipe(finalize(() => this.removing.set(null)));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.notification.success(this.transloco.translate('eventLayout.remove.done', params));
          // The removed row took the focused menu button with it.
          this.addButton()?.nativeElement.focus();
          this.changed.emit();
        },
        error: (error: unknown) => {
          this.notification.error(problemMessage(error, this.transloco));
          // Removed meanwhile, or guests seated meanwhile.
          const problem = getApiProblemDetails(error);
          if (problem?.status === 404 || problem?.code === 'EVENT_LAYOUT_HAS_GUESTS') this.changed.emit();
        },
      });
  }
}
