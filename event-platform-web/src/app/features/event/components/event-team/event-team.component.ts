import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Observable, finalize } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { EventRole } from '../../../../core/workspaces/workspace.types';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { TeamInviteDialogComponent, TeamInviteDialogData } from '../../../../shared/ui/team-invite-dialog/team-invite-dialog.component';
import { TeamTableComponent } from '../../../../shared/ui/team-table/team-table.component';
import { Team, TeamInvitation, TeamMember, TeamRoleChange } from '../../../../shared/ui/team-table/team.types';
import { EventsApi } from '../../data-access/events.api';
import { eventRoles } from '../../event-roles';

// The event's collaborators for its owners (plan 8.3 EVT-03) in the shared team table: members,
// pending invitations (sent by email, plan 16.9) and the event's seats. The API keeps at least one active owner.
@Component({
  selector: 'app-event-team',
  imports: [TeamTableComponent, TranslocoDirective],
  templateUrl: './event-team.component.html',
})
export class EventTeamComponent {
  private readonly api = inject(EventsApi);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);
  private readonly transloco = inject(TranslocoService);

  readonly eventId = input.required<string>();

  protected readonly team = rxResource({ params: () => this.eventId(), stream: ({ params }) => this.api.getTeam(params) });
  protected readonly problem = computed(() => getApiProblemDetails(this.team.error()));
  protected readonly currentUserId = computed(() => this.auth.user()?.id);
  protected readonly busy = signal<string | null>(null);
  protected readonly roles = eventRoles;

  protected invite(resend?: TeamInvitation): void {
    const eventId = this.eventId();
    this.dialog
      .open<TeamInviteDialogComponent, TeamInviteDialogData>(TeamInviteDialogComponent, {
        data: {
          title: this.transloco.translate('eventPortal.team.inviteTitle'),
          description: this.transloco.translate('eventPortal.team.inviteText'),
          roles: eventRoles,
          defaultRole: 'editor',
          roleKeyPrefix: 'workspace.roles',
          roleHintKeyPrefix: 'eventPortal.team.roleHints',
          resend,
          invite: (email, role) => this.api.invite(eventId, email, role as EventRole),
          revoke: ({ id }) => this.api.revokeInvitation(eventId, id),
        },
        width: '32rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      // An invitation sent in the dialog is pending now.
      .subscribe(() => this.team.reload());
  }

  protected changeRole({ member, role }: TeamRoleChange): void {
    this.apply(member.userId, this.api.setMemberRole(this.eventId(), member.userId, role as EventRole), 'common.team.roleChanged', {
      name: member.displayName,
    });
  }

  protected removeMember(member: TeamMember): void {
    this.apply(member.userId, this.api.removeMember(this.eventId(), member.userId), 'common.team.remove.done', {
      name: member.displayName,
    });
  }

  protected revokeInvitation(invitation: TeamInvitation): void {
    this.apply(invitation.id, this.api.revokeInvitation(this.eventId(), invitation.id), 'common.team.revoke.done', {});
  }

  // Runs one change; the API answers with the updated team. After a failure (e.g. the last owner, or a
  // change by another owner meanwhile) the team is loaded again.
  private apply(key: string, change: Observable<Team<EventRole>>, doneKey: string, params: Record<string, string>): void {
    if (this.busy()) return;

    this.busy.set(key);
    change
      .pipe(
        finalize(() => this.busy.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (team) => {
          this.team.set(team);
          this.notification.success(this.transloco.translate(doneKey, params));
        },
        error: (error: unknown) => {
          this.notification.error(getApiProblemDetails(error)?.detail || this.transloco.translate('navigationError.genericDescription'));
          this.team.reload();
        },
      });
  }
}
