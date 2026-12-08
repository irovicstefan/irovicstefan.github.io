import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Observable, finalize } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { VenueRole } from '../../../../core/workspaces/workspace.types';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { TeamInviteDialogComponent, TeamInviteDialogData } from '../../../../shared/ui/team-invite-dialog/team-invite-dialog.component';
import { TeamTableComponent } from '../../../../shared/ui/team-table/team-table.component';
import { Team, TeamInvitation, TeamMember, TeamRoleChange } from '../../../../shared/ui/team-table/team.types';
import { VenuesApi } from '../../data-access/venues.api';
import { venueRoles } from '../../venue-roles';

// The venue team for its owners (plan 8.2 VEN-12): owners and coordinators in the shared team
// table, invited by email (plan 16.9). Coordinators do not see the team. The API keeps at least one active owner.
@Component({
  selector: 'app-venue-team-page',
  imports: [EmptyStateComponent, ErrorStateComponent, LoadingStateComponent, MatButtonModule, TeamTableComponent, TranslocoDirective],
  templateUrl: './venue-team.page.html',
})
export class VenueTeamPage {
  private readonly api = inject(VenuesApi);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);
  private readonly transloco = inject(TranslocoService);

  // Bound from the route.
  readonly venueId = input.required<string>();

  protected readonly isDemo = computed(() => this.venueId() === 'demo');
  protected readonly venue = rxResource({
    params: () => (this.isDemo() ? undefined : this.venueId()),
    stream: ({ params }) => this.api.get(params),
  });
  protected readonly venueProblem = computed(() => getApiProblemDetails(this.venue.error()));
  protected readonly isOwner = computed(() => this.venue.value()?.role === 'owner');
  protected readonly team = rxResource({
    params: () => (this.isOwner() ? this.venueId() : undefined),
    stream: ({ params }) => this.api.getTeam(params),
  });
  protected readonly problem = computed(() => getApiProblemDetails(this.team.error()));
  protected readonly currentUserId = computed(() => this.auth.user()?.id);
  protected readonly busy = signal<string | null>(null);
  protected readonly roles = venueRoles;

  protected invite(resend?: TeamInvitation): void {
    const venueId = this.venueId();
    this.dialog
      .open<TeamInviteDialogComponent, TeamInviteDialogData>(TeamInviteDialogComponent, {
        data: {
          title: this.transloco.translate('venuePortal.team.inviteTitle'),
          description: this.transloco.translate('venuePortal.team.inviteText'),
          roles: venueRoles,
          defaultRole: 'coordinator',
          roleKeyPrefix: 'workspace.roles',
          roleHintKeyPrefix: 'venuePortal.team.roleHints',
          resend,
          invite: (email, role) => this.api.invite(venueId, email, role as VenueRole),
          revoke: ({ id }) => this.api.revokeInvitation(venueId, id),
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
    this.apply(member.userId, this.api.setMemberRole(this.venueId(), member.userId, role as VenueRole), 'common.team.roleChanged', {
      name: member.displayName,
    });
  }

  protected removeMember(member: TeamMember): void {
    this.apply(member.userId, this.api.removeMember(this.venueId(), member.userId), 'common.team.remove.done', {
      name: member.displayName,
    });
  }

  protected revokeInvitation(invitation: TeamInvitation): void {
    this.apply(invitation.id, this.api.revokeInvitation(this.venueId(), invitation.id), 'common.team.revoke.done', {});
  }

  // Runs one change; the API answers with the updated team. After a failure the team is loaded again.
  private apply(key: string, change: Observable<Team<VenueRole>>, doneKey: string, params: Record<string, string>): void {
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
