import { Component, DestroyRef, booleanAttribute, computed, inject, input, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Observable, finalize } from 'rxjs';
import { TeamInviteDialogComponent, TeamInviteDialogData } from '../../../shared/ui/team-invite-dialog/team-invite-dialog.component';
import { NotificationService } from '../../../shared/ui/notification/notification.service';
import { TeamTableComponent } from '../../../shared/ui/team-table/team-table.component';
import { Team, TeamInvitation, TeamMember, TeamRoleChange } from '../../../shared/ui/team-table/team.types';
import { AuthService } from '../../auth/auth.service';
import { getApiProblemDetails } from '../../http/api-problem-details';
import { problemMessage } from '../../http/problem-message';
import { TeamClient } from '../team-client';

// Managing one team (plan 16.7.2, 16.9) wherever people are managed: loads it through the client,
// shows it in the shared team table, invites in the shared dialog and runs one change at a time. The
// API answers each change with the updated team; after a failure (the last owner, a change by someone
// else meanwhile) the team is loaded again.
@Component({
  selector: 'app-team-manager',
  imports: [TeamTableComponent, TranslocoDirective],
  templateUrl: './team-manager.component.html',
})
export class TeamManagerComponent {
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);
  private readonly transloco = inject(TranslocoService);

  readonly client = input.required<TeamClient>();
  readonly heading = input.required<string>();
  readonly description = input<string>();
  readonly roles = input.required<readonly string[]>();
  readonly defaultRole = input.required<string>();
  // `<roleHintKeyPrefix>.<role>` explains what a role may do in the invite dialog.
  readonly roleHintKeyPrefix = input<string>();
  readonly inviteTitle = input.required<string>();
  readonly inviteText = input.required<string>();
  // The admin's venue team: an existing account joins at once (see TeamInviteDialogData).
  readonly addsExistingAccounts = input(false, { transform: booleanAttribute });
  // E.g. a deactivated venue takes no new members.
  readonly canInvite = input(true, { transform: booleanAttribute });
  // The admin opens a member's account from the team (see TeamTableComponent).
  readonly memberLinkBase = input<string>();

  protected readonly team = rxResource({ params: () => this.client(), stream: ({ params }) => params.get() });
  protected readonly problem = computed(() => getApiProblemDetails(this.team.error()));
  protected readonly currentUserId = computed(() => this.auth.user()?.id);
  protected readonly busy = signal<string | null>(null);

  protected invite(resend?: TeamInvitation): void {
    const client = this.client();
    this.dialog
      .open<TeamInviteDialogComponent, TeamInviteDialogData>(TeamInviteDialogComponent, {
        data: {
          title: this.inviteTitle(),
          description: this.inviteText(),
          roles: this.roles(),
          defaultRole: this.defaultRole(),
          roleKeyPrefix: 'workspace.roles',
          roleHintKeyPrefix: this.roleHintKeyPrefix(),
          addsExistingAccounts: this.addsExistingAccounts(),
          resend,
          invite: (email, role) => client.invite(email, role),
          revoke: ({ id }) => client.revokeInvitation(id),
        },
        width: '32rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      // A member added or an invitation sent in the dialog shows in the team now.
      .subscribe(() => this.team.reload());
  }

  protected changeRole({ member, role }: TeamRoleChange): void {
    this.apply(member.userId, this.client().setMemberRole(member.userId, role), 'common.team.roleChanged', { name: member.displayName });
  }

  protected removeMember(member: TeamMember): void {
    this.apply(member.userId, this.client().removeMember(member.userId), 'common.team.remove.done', { name: member.displayName });
  }

  protected revokeInvitation(invitation: TeamInvitation): void {
    this.apply(invitation.id, this.client().revokeInvitation(invitation.id), 'common.team.revoke.done', {});
  }

  private apply(key: string, change: Observable<Team>, doneKey: string, params: Record<string, string>): void {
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
          this.notification.error(problemMessage(error, this.transloco));
          this.team.reload();
        },
      });
  }
}
