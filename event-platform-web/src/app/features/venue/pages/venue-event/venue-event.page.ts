import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { filter, finalize, map } from 'rxjs';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import {
  EventDraftDialogComponent,
  EventDraftDialogData,
  EventDraftDialogResult,
} from '../../../../core/events/event-draft-dialog/event-draft-dialog.component';
import { EventHallSectionComponent } from '../../../../core/events/layout/event-hall-section/event-hall-section.component';
import { VenueEvent, organizerState, organizerStateTone } from '../../../../core/events/venue-event';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { problemMessage } from '../../../../core/http/problem-message';
import { LanguageService } from '../../../../core/i18n/language.service';
import { isPrototypeVenue } from '../../../../core/prototype/prototype-data';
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
import { PrototypeVenueEventComponent } from '../../components/prototype-venue-event/prototype-venue-event.component';
import { VenuesApi } from '../../data-access/venues.api';
import { VenueSummary } from '../../data-access/venues.types';

// The venue's view of one event. Before activation (organizer payment) it shows only the basics, the
// hall with a link to the event's layout, and the handover to the organizer in the shared team table: owners invite the organizer by email
// (plan 7.1, 8.2 VEN-03, 16.9) and edit the draft until the organizer accepts. Owners can delete the
// event also afterwards, as they created it. The guest list, seating, exports and staff access unlock
// after activation (plan 15.1); until those exist, the example venue ("demo") shows them with
// prototype data (PrototypeVenueEventComponent).
@Component({
  selector: 'app-venue-event-page',
  imports: [
    ErrorStateComponent,
    EventHallSectionComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatIconModule,
    PrototypeVenueEventComponent,
    RouterLink,
    SettingActionComponent,
    StatusBadgeComponent,
    TeamTableComponent,
    TranslocoDirective,
  ],
  templateUrl: './venue-event.page.html',
})
export class VenueEventPage {
  private readonly api = inject(VenuesApi);
  private readonly confirmation = inject(ConfirmationDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly language = inject(LanguageService);
  private readonly notifications = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // Bound from the route.
  readonly eventId = input.required<string>();
  readonly venueId = input.required<string>();

  protected readonly isDemo = computed(() => isPrototypeVenue(this.venueId()));

  private readonly ids = computed(() => (this.isDemo() ? undefined : { venueId: this.venueId(), eventId: this.eventId() }));
  // The venue and the account's role in it, resolved by the portal route; the API checks the role again.
  readonly venue = input.required<VenueSummary>({ alias: 'workspace' });
  protected readonly canManage = computed(() => this.venue().role === 'owner');
  // Name and date belong to the venue only until an organizer owns the event (plan 6.2).
  protected readonly canEditDraft = computed(() => this.canManage() && this.venueEvent.value()?.organizers.length === 0);
  // Owners delete the event also once an organizer owns it; then the warning names who loses access.
  protected readonly deleteKey = computed(() =>
    this.venueEvent.value()?.organizers.length ? 'venuePortal.deleteOwned' : 'venuePortal.delete',
  );
  protected readonly venueEvent = rxResource({
    params: this.ids,
    stream: ({ params }) => this.api.getEvent(params.venueId, params.eventId),
  });
  protected readonly problem = computed(() => getApiProblemDetails(this.venueEvent.error()));
  protected readonly layoutClient = computed(() => this.api.eventLayout(this.venueId(), this.eventId()));
  protected readonly details = computed(() => {
    const event = this.venueEvent.value();
    if (!event) return undefined;
    const state = organizerState(event);
    return {
      state,
      tone: organizerStateTone[state],
      dateLabel: dateOnlyFormat(this.language.active()).format(new Date(event.date)),
      createdLabel: new Intl.DateTimeFormat(this.language.active(), { dateStyle: 'long' }).format(new Date(event.createdAtUtc)),
    };
  });
  // The organizer section: organizers and the pending handover, which only an owner may revoke.
  protected readonly handover = computed(() => {
    const event = this.venueEvent.value();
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
    const ids = this.ids();
    if (!ids || this.busy()) return;

    this.dialog
      .open<TeamInviteDialogComponent, TeamInviteDialogData>(TeamInviteDialogComponent, {
        data: {
          title: this.transloco.translate('venuePortal.invitation.title'),
          description: this.transloco.translate('venuePortal.invitation.text'),
          roles: ['owner'],
          defaultRole: 'owner',
          roleKeyPrefix: 'workspace.roles',
          roleHintKeyPrefix: 'venuePortal.invitation.roleHints',
          resend,
          invite: (email) =>
            this.api
              .issueOwnerInvitation(ids.venueId, ids.eventId, email)
              .pipe(map((link) => ({ ...link, id: handoverInvitationId, role: 'owner' }))),
          revoke: () => this.api.revokeOwnerInvitation(ids.venueId, ids.eventId),
        },
        width: '32rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.venueEvent.reload());
  }

  protected revokeInvitation(): void {
    const ids = this.ids();
    if (!ids || this.busy()) return;

    this.running.set('revoke');
    this.api
      .revokeOwnerInvitation(ids.venueId, ids.eventId)
      .pipe(
        finalize(() => this.running.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (event) => {
          this.venueEvent.set(event);
          this.notifications.success(this.transloco.translate('common.team.revoke.done'));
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
          save: (request) => this.api.updateEvent(event.venueId, event.id, request),
          inviteOrganizer: (eventId, email) => this.api.issueOwnerInvitation(event.venueId, eventId, email),
        },
        width: '32rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe(({ event: saved }) => {
        this.venueEvent.set(saved);
        this.notifications.success(this.transloco.translate('eventDraft.saved'));
      });
  }

  protected deleteEvent(event: VenueEvent): void {
    const ids = this.ids();
    if (!ids || this.busy()) return;

    const params = { name: event.name };
    const prefix = this.deleteKey();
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
          .deleteEvent(ids.venueId, ids.eventId)
          .pipe(
            finalize(() => this.deleting.set(false)),
            takeUntilDestroyed(this.destroyRef),
          )
          .subscribe({
            next: () => {
              this.notifications.success(this.transloco.translate(`${prefix}.done`, params));
              void this.router.navigate(['..'], { relativeTo: this.route });
            },
            error: (error: unknown) => this.fail(error),
          });
      });
  }

  // The event may have changed meanwhile (e.g. the organizer accepted), so it is loaded again.
  private fail(error: unknown): void {
    this.notifications.error(problemMessage(error, this.transloco));
    this.venueEvent.reload();
  }
}
