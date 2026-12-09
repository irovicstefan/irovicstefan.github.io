import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, ElementRef, Injector, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { Router } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Observable, finalize } from 'rxjs';
import { emailAddress, emailAddressMaxLength } from '../../forms/email-address';
import { requiredText } from '../../forms/required-text';
import { ErrorStateComponent } from '../error-state/error-state.component';
import { InvitationLinkComponent, IssuedInvitationLink } from '../invitation-link/invitation-link.component';
import { NotificationService } from '../notification/notification.service';
import { TeamInvitationLink, TeamInviteResult, TeamMemberAdded } from '../team-table/team.types';

export interface TeamInviteDialogData {
  readonly title: string;
  readonly description: string;
  // One role skips the choice (e.g. the organizer of an event is always its owner).
  readonly roles: readonly string[];
  readonly defaultRole: string;
  readonly roleKeyPrefix: string;
  // `<roleHintKeyPrefix>.<role>` explains what the chosen role may do.
  readonly roleHintKeyPrefix?: string;
  // The platform admin's venue team adds an existing account at once instead of inviting it (plan 16.9);
  // the hint, the button and the error say so.
  readonly addsExistingAccounts?: boolean;
  // Sends a pending invitation again: the address stays, the role may change. The new invitation
  // replaces the pending one, so its old link stops working.
  readonly resend?: { readonly email: string; readonly role: string };
  // With `addsExistingAccounts`, the answer may be a member added at once instead of an invitation.
  readonly invite: (email: string, role: string) => Observable<TeamInviteResult>;
  readonly revoke: (link: TeamInvitationLink) => Observable<unknown>;
}

interface IssuedLink extends IssuedInvitationLink {
  readonly source: TeamInvitationLink;
}

// Inviting into any team (plan 16.7.2, 16.9): enter the address and the role, and the API emails the
// invitation, which only the account with that address can accept. Afterwards the dialog confirms the
// address and offers the link once for copying, e.g. to send it by message too; when the email could
// not be sent, it says so and offers to send it again. Problems (a full team, an existing member, the
// daily limit) are shown in the dialog; closing it lets the parent reload the team. In the admin portal
// an existing account is added at once; the dialog then confirms the new member instead.
@Component({
  selector: 'app-team-invite-dialog',
  imports: [
    ErrorStateComponent,
    InvitationLinkComponent,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    ReactiveFormsModule,
    TranslocoDirective,
  ],
  templateUrl: './team-invite-dialog.component.html',
  styleUrl: './team-invite-dialog.component.scss',
})
export class TeamInviteDialogComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject<MatDialogRef<TeamInviteDialogComponent>>(MatDialogRef);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  protected readonly data = inject<TeamInviteDialogData>(MAT_DIALOG_DATA);

  protected readonly emailMaxLength = emailAddressMaxLength;
  private readonly sendErrorKey = this.data.addsExistingAccounts ? 'common.team.addError' : 'common.team.inviteError';
  protected readonly form = new FormGroup({
    email: new FormControl(this.data.resend?.email ?? '', { nonNullable: true, validators: [requiredText, emailAddress] }),
    role: new FormControl(this.data.resend?.role ?? this.data.defaultRole, { nonNullable: true, validators: Validators.required }),
  });
  protected readonly issued = signal<IssuedLink | null>(null);
  protected readonly added = signal<TeamMemberAdded | null>(null);
  protected readonly running = signal<'invite' | 'revoke' | null>(null);
  protected readonly error = signal<{ readonly titleKey: string; readonly message: string; readonly traceId?: string } | null>(null);
  // Receives focus once the invitation is sent or the member added, because the form and its button are gone.
  private readonly result = viewChild<ElementRef<HTMLElement>>('result');

  protected submit(): void {
    if (this.running() || this.issued() || this.added()) return;

    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const { email, role } = this.form.getRawValue();
    this.send(email.trim(), role);
  }

  // After a failed email: a new invitation to the same address replaces the one just issued.
  protected sendAgain(link: IssuedLink): void {
    if (this.running()) return;

    this.send(link.source.email, link.source.role);
  }

  protected revoke(link: IssuedLink): void {
    if (this.running()) return;

    this.error.set(null);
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
        error: (error: unknown) => this.fail(error, 'common.team.revokeError'),
      });
  }

  private send(email: string, role: string): void {
    this.error.set(null);
    this.run('invite');
    this.data
      .invite(email, role)
      .pipe(
        finalize(() => this.run(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (result) => {
          if ('member' in result) {
            this.issued.set(null);
            this.added.set(result);
          } else {
            const path = this.router.serializeUrl(this.router.createUrlTree(['/invite', result.token]));
            this.issued.set({ source: result, expiresAtUtc: result.expiresAtUtc, url: new URL(path, this.document.baseURI).href });
          }
          afterNextRender(() => this.result()?.nativeElement.focus(), { injector: this.injector });
        },
        error: (error: unknown) => this.fail(error, this.sendErrorKey),
      });
  }

  // The API answers with problem details (RFC 9457) whose `detail` is already in the user's language.
  private fail(error: unknown, titleKey: string): void {
    const problem: { detail?: string; traceId?: string } | null = error instanceof HttpErrorResponse ? error.error : null;
    this.error.set({ titleKey, message: problem?.detail || this.transloco.translate('common.actionFailed'), traceId: problem?.traceId });
  }

  private run(action: 'invite' | 'revoke' | null): void {
    this.running.set(action);
    this.dialogRef.disableClose = action !== null;
  }
}
