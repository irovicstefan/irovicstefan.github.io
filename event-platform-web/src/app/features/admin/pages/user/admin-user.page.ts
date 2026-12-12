import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Observable, filter, finalize, switchMap } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { problemMessage } from '../../../../core/http/problem-message';
import { LanguageService } from '../../../../core/i18n/language.service';
import { ConfirmationDialogService } from '../../../../shared/ui/confirmation-dialog/confirmation-dialog.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { SettingActionComponent } from '../../../../shared/ui/setting-action/setting-action.component';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';
import { AdminApi } from '../../data-access/admin.api';
import { AdminUserDetail } from '../../data-access/admin.types';

type UserAction = 'active' | 'admin';

// Account detail for the platform admin (plan 19.1): status, admin role and memberships.
// The admin cannot change their own account here; the API enforces the same rule.
@Component({
  selector: 'app-admin-user-page',
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    RouterLink,
    SettingActionComponent,
    StatusBadgeComponent,
    TranslocoDirective,
  ],
  templateUrl: './admin-user.page.html',
})
export class AdminUserPage {
  private readonly api = inject(AdminApi);
  private readonly auth = inject(AuthService);
  private readonly confirmation = inject(ConfirmationDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly language = inject(LanguageService);
  private readonly notification = inject(NotificationService);
  private readonly transloco = inject(TranslocoService);

  readonly userId = input.required<string>();

  protected readonly account = rxResource({ params: () => this.userId(), stream: ({ params }) => this.api.getUser(params) });
  protected readonly problem = computed(() => getApiProblemDetails(this.account.error()));
  protected readonly isSelf = computed(() => this.auth.user()?.id === this.userId());
  protected readonly running = signal<UserAction | null>(null);
  protected readonly labels = computed(() => {
    const account = this.account.value();
    if (!account) return null;
    const locale = this.language.active();
    const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
    const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
    return {
      createdAt: dateTime.format(new Date(account.createdAtUtc)),
      lastSignInAt: account.lastSignInAtUtc ? dateTime.format(new Date(account.lastSignInAtUtc)) : null,
      eventDates: new Map(account.events.map((event) => [event.id, date.format(new Date(event.date))])),
    };
  });
  protected readonly venueColumns = ['name', 'role', 'status'];
  protected readonly eventColumns = ['name', 'date', 'role'];

  protected toggleActive(account: AdminUserDetail): void {
    const activate = !account.isActive;
    const key = activate ? 'activate' : 'deactivate';
    this.run('active', `admin.user.${key}`, account, activate ? 'default' : 'danger', () => this.api.setUserActive(account.id, activate));
  }

  protected toggleAdmin(account: AdminUserDetail): void {
    const grant = !account.isAdmin;
    const key = grant ? 'grantAdmin' : 'revokeAdmin';
    this.run('admin', `admin.user.${key}`, account, grant ? 'default' : 'danger', () => this.api.setUserAdmin(account.id, grant));
  }

  // Confirms the action (texts under `<prefix>.title|message|confirm|done`), then applies it.
  private run(
    action: UserAction,
    prefix: string,
    account: AdminUserDetail,
    tone: 'default' | 'danger',
    change: () => Observable<AdminUserDetail>,
  ): void {
    if (this.running()) return;

    const params = { name: account.displayName };
    this.confirmation
      .confirm({
        title: this.transloco.translate(`${prefix}.title`, params),
        message: this.transloco.translate(`${prefix}.message`, params),
        confirmLabel: this.transloco.translate(`${prefix}.confirm`),
        tone,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.running.set(action);
          return change().pipe(finalize(() => this.running.set(null)));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updated) => {
          this.account.set(updated);
          this.notification.success(this.transloco.translate(`${prefix}.done`, params));
        },
        error: (error: unknown) => this.notification.error(problemMessage(error, this.transloco)),
      });
  }
}
