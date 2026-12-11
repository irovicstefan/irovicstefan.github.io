import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { filter, finalize, map } from 'rxjs';
import {
  EventDraftDialogComponent,
  EventDraftDialogData,
  EventDraftDialogResult,
} from '../../../../core/events/event-draft-dialog/event-draft-dialog.component';
import { VenueEvent, organizerState, organizerStateTone } from '../../../../core/events/venue-event';
import { EventHallSectionComponent } from '../../../../core/events/layout/event-hall-section/event-hall-section.component';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { problemMessage } from '../../../../core/http/problem-message';
import { LanguageService } from '../../../../core/i18n/language.service';
import { dateOnlyFormat } from '../../../../shared/date/date-only';
import { ConfirmationDialogService } from '../../../../shared/ui/confirmation-dialog/confirmation-dialog.service';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { SettingActionComponent } from '../../../../shared/ui/setting-action/setting-action.component';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';
import { TeamInviteDialogComponent, TeamInviteDialogData } from '../../../../shared/ui/team-invite-dialog/team-invite-dialog.component';
import { handoverInvitationId, ownerHandover } from '../../../../shared/ui/team-table/owner-handover';
import { TeamTableComponent } from '../../../../shared/ui/team-table/team-table.component';
import { TeamInvitation } from '../../../../shared/ui/team-table/team.types';
import { AdminApi } from '../../data-access/admin.api';

// One event draft with the handover to its organizer (plan 7.1) in the shared team table: a
// single-use invitation, emailed to the organizer, that makes them the event owner (only for an active venue). Until then the admin can
// edit the draft; deleting stays possible afterwards for support and clean-up (soft delete).
// The hall links to the event's layout; event content (guests, seating) is not shown here.
@Component({
  selector: 'app-admin-event-page',
  imports: [
    ErrorStateComponent,
    EventHallSectionComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatIconModule,
    RouterLink,
    SettingActionComponent,
    StatusBadgeComponent,
    TeamTableComponent,
    TranslocoDirective,
  ],
  templateUrl: './admin-event.page.html',
})
export class AdminEventPage {
  private readonly api = inject(AdminApi);
  private readonly confirmation = inject(ConfirmationDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly language = inject(LanguageService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // Bound from the route.
  readonly eventId = input.required<string>();

  protected readonly event = rxResource({ params: () => this.eventId(), stream: ({ params }) => this.api.getEvent(params) });
  protected readonly problem = computed(() => getApiProblemDetails(this.event.error()));
  protected readonly layoutClient = computed(() => this.api.eventLayout(this.eventId()));

  // After the hall is chosen: the event shows its hall (the template's `event` is the loaded value).
  protected reloadEvent(): void {
    this.event.reload();
  }
  protected readonly details = computed(() => {
    const event = this.event.value();
    if (!event) return undefined;
    const state = organizerState(event);
    return {
      state,
      tone: organizerStateTone[state],
      dateLabel: dateOnlyFormat(this.language.active()).format(new Date(event.date)),
      createdLabel: new Intl.DateTimeFormat(this.language.active(), { dateStyle: 'long' }).format(new Date(event.createdAtUtc)),
    };
  });
  // The organizer section: organizers and the pending handover (only for an active venue).
  protected readonly handover = computed(() => {
    const event = this.event.value();
    return event ? ownerHandover(event.organizers, event.ownerInvitation) : { members: [], invitations: [] };
  });
  // One handover at a time: a new invitation only while the event has neither an organizer nor a pending
  // invitation; the pending one is sent again from its row.
  protected readonly canInviteOrganizer = computed(() => this.handover().members.length === 0 && this.handover().invitations.length === 0);
  protected readonly running = signal<'revoke' | null>(null);
  protected readonly deleting = signal(false);
  protected readonly busy = computed(() => this.running() !== null || this.deleting());

  // Also sends the pending invitation again (`resend`), which replaces it.
  protected inviteOrganizer(resend?: TeamInvitation): void {
    if (this.busy()) return;

    const eventId = this.eventId();
    this.dialog
      .open<TeamInviteDialogComponent, TeamInviteDialogData>(TeamInviteDialogComponent, {
        data: {
          title: this.transloco.translate('admin.event.inviteTitle'),
          description: this.transloco.translate('admin.event.invitationText'),
          roles: ['owner'],
          defaultRole: 'owner',
          roleKeyPrefix: 'workspace.roles',
          roleHintKeyPrefix: 'admin.event.roleHints',
          resend,
          invite: (email) =>
            this.api.issueOwnerInvitation(eventId, email).pipe(map((link) => ({ ...link, id: handoverInvitationId, role: 'owner' }))),
          revoke: () => this.api.revokeOwnerInvitation(eventId),
        },
        width: '32rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.event.reload());
  }

  protected revokeInvitation(): void {
    if (this.busy()) return;

    this.running.set('revoke');
    this.api
      .revokeOwnerInvitation(this.eventId())
      .pipe(
        finalize(() => this.running.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (event) => {
          this.event.set(event);
          this.notification.success(this.transloco.translate('common.team.revoke.done'));
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  protected editEvent(event: VenueEvent): void {
    if (this.busy()) return;

    this.dialog
      .open<EventDraftDialogComponent, EventDraftDialogData, EventDraftDialogResult>(EventDraftDialogComponent, {
        data: {
          event,
          save: (request) => this.api.updateEvent(event.id, request),
          inviteOrganizer: (eventId, email) => this.api.issueOwnerInvitation(eventId, email),
        },
        width: '32rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe(({ event: saved }) => {
        this.event.set(saved);
        this.notification.success(this.transloco.translate('eventDraft.saved'));
      });
  }

  protected deleteEvent(event: VenueEvent): void {
    if (this.busy()) return;

    const params = { name: event.name };
    // An event with an organizer gets its own warning: its members lose access.
    const prefix = event.organizers.length ? 'admin.event.deleteOwned' : 'admin.event.delete';
    this.confirmation
      .confirm({
        title: this.transloco.translate(`${prefix}.title`, params),
        message: this.transloco.translate(`${prefix}.message`, params),
        confirmLabel: this.transloco.translate(`${prefix}.confirm`),
        tone: 'danger',
      })
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.deleting.set(true);
        this.api
          .deleteEvent(event.id)
          .pipe(
            finalize(() => this.deleting.set(false)),
            takeUntilDestroyed(this.destroyRef),
          )
          .subscribe({
            next: () => {
              this.notification.success(this.transloco.translate(`${prefix}.done`, params));
              void this.router.navigate(['..'], { relativeTo: this.route });
            },
            error: (error: unknown) => this.fail(error),
          });
      });
  }

  // The event may have changed meanwhile (e.g. the organizer accepted), so it is loaded again.
  private fail(error: unknown): void {
    this.notification.error(problemMessage(error, this.transloco));
    this.event.reload();
  }
}
