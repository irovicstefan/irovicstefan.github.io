import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { Router } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Observable, finalize } from 'rxjs';
import { ErrorStateComponent } from '../error-state/error-state.component';
import { InvitationLinkComponent, IssuedInvitationLink } from '../invitation-link/invitation-link.component';
import { NotificationService } from '../notification/notification.service';
import { TeamInvitationLink } from '../team-table/team.types';

export interface TeamInviteDialogData {
  readonly title: string;
  readonly description: string;
  // One role skips the choice (e.g. the organizer of an event is always its owner).
  readonly roles: readonly string[];
  readonly defaultRole: string;
  readonly roleKeyPrefix: string;
  // `<roleHintKeyPrefix>.<role>` explains what the chosen role may do.
  readonly roleHintKeyPrefix?: string;
  readonly invite: (role: string) => Observable<TeamInvitationLink>;
  readonly revoke: (link: TeamInvitationLink) => Observable<unknown>;
}

interface IssuedLink extends IssuedInvitationLink {
  readonly source: TeamInvitationLink;
}

// Inviting into any team (plan 16.7.2): choose the role, create a single-use link and copy it once.
// The person who invites sends the link themselves. Problems (a full team, the daily limit) are shown
// in the dialog; closing it lets the parent reload the team, which lists the link as pending.
@Component({
  selector: 'app-team-invite-dialog',
  imports: [
    ErrorStateComponent,
    InvitationLinkComponent,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    ReactiveFormsModule,
    TranslocoDirective,
  ],
  templateUrl: './team-invite-dialog.component.html',
})
export class TeamInviteDialogComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject<MatDialogRef<TeamInviteDialogComponent>>(MatDialogRef);
  private readonly document = inject(DOCUMENT);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  protected readonly data = inject<TeamInviteDialogData>(MAT_DIALOG_DATA);

  protected readonly form = new FormGroup({ role: new FormControl(this.data.defaultRole, { nonNullable: true }) });
  protected readonly issued = signal<IssuedLink | null>(null);
  protected readonly running = signal<'invite' | 'revoke' | null>(null);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly traceId = signal<string | undefined>(undefined);

  protected submit(): void {
    if (this.running() || this.issued()) return;

    this.errorMessage.set(null);
    this.run('invite');
    this.data
      .invite(this.form.controls.role.value)
      .pipe(
        finalize(() => this.run(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (source) => {
          const path = this.router.serializeUrl(this.router.createUrlTree(['/invite', source.token]));
          this.issued.set({ source, expiresAtUtc: source.expiresAtUtc, url: new URL(path, this.document.baseURI).href });
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  protected revoke(link: IssuedLink): void {
    if (this.running()) return;

    this.run('revoke');
    this.data
      .revoke(link.source)
      .pipe(
        finalize(() => this.run(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.notification.success(this.transloco.translate('common.team.revoke.done'));
          this.dialogRef.close();
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  // The API answers with problem details (RFC 9457) whose `detail` is already in the user's language.
  private fail(error: unknown): void {
    const problem: { detail?: string; traceId?: string } | null = error instanceof HttpErrorResponse ? error.error : null;
    this.errorMessage.set(problem?.detail || this.transloco.translate('common.team.inviteError'));
    this.traceId.set(problem?.traceId);
  }

  private run(action: 'invite' | 'revoke' | null): void {
    this.running.set(action);
    this.dialogRef.disableClose = action !== null;
  }
}
