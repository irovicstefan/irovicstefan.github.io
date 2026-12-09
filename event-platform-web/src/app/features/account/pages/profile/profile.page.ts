import { Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { filter, finalize, switchMap } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { problemMessage } from '../../../../core/http/problem-message';
import { WorkspaceService } from '../../../../core/workspaces/workspace.service';
import { requiredText } from '../../../../shared/forms/required-text';
import { ConfirmationDialogService } from '../../../../shared/ui/confirmation-dialog/confirmation-dialog.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { SettingActionComponent } from '../../../../shared/ui/setting-action/setting-action.component';
import { SessionsApi } from '../../data-access/sessions.api';

// Same limit as the API (AppUser.MaxDisplayNameLength).
const nameMaxLength = 120;

// Profile: the account's name and email, and "sign out everywhere else" for a device left signed in
// (plan 16.8). It is also the start page of an account without memberships, which learns here how access
// is granted: event creation starts at the venue (plan 7.1), so organizers get access through an
// invitation link and venue owners when the platform connects their venue.
@Component({
  selector: 'app-profile-page',
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule,
    SettingActionComponent,
    TranslocoDirective,
  ],
  templateUrl: './profile.page.html',
})
export class ProfilePage {
  private readonly auth = inject(AuthService);
  private readonly confirmation = inject(ConfirmationDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly notification = inject(NotificationService);
  private readonly sessionsApi = inject(SessionsApi);
  private readonly transloco = inject(TranslocoService);
  private readonly workspaces = inject(WorkspaceService);

  protected readonly user = this.auth.user;
  protected readonly memberships = rxResource({ stream: () => this.workspaces.memberships() });
  // Shown only when memberships are known to be empty; a failed load does not claim "no access".
  protected readonly hasNoAccess = computed(() => {
    if (!this.memberships.hasValue()) {
      return false;
    }
    const { admin, events, venues } = this.memberships.value();
    return !admin && !events.length && !venues.length;
  });

  protected readonly nameMaxLength = nameMaxLength;
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [requiredText, Validators.maxLength(nameMaxLength)] }),
  });
  protected readonly savingName = signal(false);
  protected readonly signingOut = signal(false);

  constructor() {
    // The form follows the saved name; a failed save keeps what was typed.
    effect(() => {
      const name = this.user()?.displayName ?? '';
      untracked(() => this.form.reset({ name }));
    });
  }

  protected saveName(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.form.pristine || this.savingName()) return;

    this.savingName.set(true);
    this.auth
      .setDisplayName(this.form.controls.name.value.trim())
      .pipe(
        finalize(() => this.savingName.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => this.notification.success(this.transloco.translate('account.nameSaved')),
        error: (error: unknown) => this.fail(error),
      });
  }

  // For a device left signed in somewhere; this one stays signed in.
  protected signOutOthers(): void {
    if (this.signingOut()) return;

    const t = (key: string) => this.transloco.translate(`account.signOutOthers.${key}`);
    this.confirmation
      .confirm({ title: t('title'), message: t('message'), confirmLabel: t('confirm'), tone: 'danger' })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.signingOut.set(true);
          return this.sessionsApi.revokeOthers().pipe(finalize(() => this.signingOut.set(false)));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => this.notification.success(t('done')),
        error: (error: unknown) => this.fail(error),
      });
  }

  private fail(error: unknown): void {
    this.notification.error(problemMessage(error, this.transloco));
  }
}
