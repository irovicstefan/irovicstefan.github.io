import { Component, DestroyRef, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { filter } from 'rxjs';
import { ConfirmationDialogService } from '../confirmation-dialog/confirmation-dialog.service';
import { ErrorStateComponent } from '../error-state/error-state.component';
import { LoadingStateComponent } from '../loading-state/loading-state.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';
import { TeamInvitation, TeamMember, TeamRoleChange } from './team.types';

type TeamRow =
  | { readonly kind: 'member'; readonly key: string; readonly member: TeamMember }
  | { readonly kind: 'invitation'; readonly key: string; readonly invitation: TeamInvitation };

// The one way people are managed (plan 16.7.2): a team of an event or venue in a table section.
// Pending invitations are rows next to the members, with the address they were sent to, and the
// header shows the seats taken and the invite action. The parent loads the team and performs the
// requests (sending an invitation again opens its invite dialog); removing a member, revoking an
// invitation and granting `ownerRole` are confirmed here. Role names are shown through
// `<roleKeyPrefix>.<role>` translation keys. Content marked `teamActions` goes next to the invite
// button (e.g. adding an existing account).
@Component({
  selector: 'app-team-table',
  imports: [
    ErrorStateComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatDividerModule,
    MatIconModule,
    MatMenuModule,
    MatProgressSpinnerModule,
    MatTableModule,
    MatTooltipModule,
    RouterLink,
    StatusBadgeComponent,
    TranslocoDirective,
  ],
  templateUrl: './team-table.component.html',
})
export class TeamTableComponent {
  private readonly confirmation = inject(ConfirmationDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly transloco = inject(TranslocoService);

  readonly heading = input.required<string>();
  readonly description = input<string>();
  // What an empty table says instead of the generic "no members yet" (e.g. no organizer yet).
  readonly emptyText = input<string>();
  readonly members = input<readonly TeamMember[]>([]);
  readonly invitations = input<readonly TeamInvitation[]>([]);
  // Seats shared by members and pending invitations; null shows no count.
  readonly memberLimit = input<number | null>(null);
  readonly roles = input<readonly string[]>([]);
  readonly roleKeyPrefix = input.required<string>();
  // Granting this role gives the same rights as the person granting it, so it is confirmed.
  readonly ownerRole = input<string>();
  // Links each name to `<memberLinkBase>/<userId>` (e.g. the account page in the admin portal).
  readonly memberLinkBase = input<string>();
  // The own row has no actions, so nobody locks themselves out.
  readonly currentUserId = input<string>();
  readonly canManageMembers = input(false, { transform: booleanAttribute });
  readonly canManageInvitations = input(false, { transform: booleanAttribute });
  // A further condition of the parent, e.g. one handover invitation at a time.
  readonly canInvite = input(true, { transform: booleanAttribute });
  readonly inviteLabel = input<string>();
  // The member (userId) or invitation (id) being changed.
  readonly busy = input<string | null>(null);
  readonly loading = input(false, { transform: booleanAttribute });
  readonly errorMessage = input<string | null>(null);
  readonly traceId = input<string>();

  readonly invite = output<void>();
  readonly roleChange = output<TeamRoleChange>();
  readonly remove = output<TeamMember>();
  readonly revoke = output<TeamInvitation>();
  readonly resend = output<TeamInvitation>();
  readonly retry = output<void>();

  protected readonly columns = ['person', 'role', 'status', 'actions'];
  protected readonly headingId = `ep-team-${nextId++}`;
  protected readonly rows = computed<readonly TeamRow[]>(() => [
    ...this.members().map((member) => ({ kind: 'member' as const, key: `member:${member.userId}`, member })),
    ...this.invitations().map((invitation) => ({ kind: 'invitation' as const, key: `invitation:${invitation.id}`, invitation })),
  ]);
  protected readonly seatsTaken = computed(() => this.members().length + this.invitations().length);
  protected readonly full = computed(() => {
    const limit = this.memberLimit();
    return limit !== null && this.seatsTaken() >= limit;
  });
  protected readonly inviteAvailable = computed(() => this.canManageInvitations() && this.canInvite());
  private readonly language = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });
  private readonly dateFormat = computed(() => new Intl.DateTimeFormat(this.language(), { dateStyle: 'medium' }));

  protected readonly trackRow = (_: number, row: TeamRow) => row.key;

  protected formatDate(value: string): string {
    return this.dateFormat().format(new Date(value));
  }

  protected hasActions(row: TeamRow): boolean {
    return row.kind === 'member' ? this.canManageMembers() && row.member.userId !== this.currentUserId() : this.canManageInvitations();
  }

  protected isBusy(row: TeamRow): boolean {
    return this.busy() === (row.kind === 'member' ? row.member.userId : row.invitation.id);
  }

  protected roleLabel(role: string): string {
    return this.transloco.translate(`${this.roleKeyPrefix()}.${role}`);
  }

  protected requestRoleChange(member: TeamMember, role: string): void {
    if (role !== this.ownerRole()) {
      this.roleChange.emit({ member, role });
      return;
    }
    this.confirm('makeOwner', { name: member.displayName, role: this.roleLabel(role) }, 'default', () =>
      this.roleChange.emit({ member, role }),
    );
  }

  protected requestRemove(member: TeamMember): void {
    this.confirm('remove', { name: member.displayName }, 'danger', () => this.remove.emit(member));
  }

  protected requestRevoke(invitation: TeamInvitation): void {
    this.confirm('revoke', { email: invitation.email }, 'danger', () => this.revoke.emit(invitation));
  }

  // Asks with the texts under `common.team.<kind>.title|message|confirm`.
  private confirm(kind: string, params: Record<string, string>, tone: 'default' | 'danger', proceed: () => void): void {
    const t = (key: string) => this.transloco.translate(`common.team.${kind}.${key}`, params);
    this.confirmation
      .confirm({ title: t('title'), message: t('message'), confirmLabel: t('confirm'), tone })
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe(proceed);
  }
}

let nextId = 0;
