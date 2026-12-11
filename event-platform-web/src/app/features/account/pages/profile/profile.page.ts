import { Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { filter, finalize, switchMap } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { problemMessage } from '../../../../core/http/problem-message';
import { AppLanguage } from '../../../../core/i18n/i18n.config';
import { LanguageService } from '../../../../core/i18n/language.service';
import { ThemePreference, ThemeService, themeOptions } from '../../../../core/theme/theme.service';
import { upcomingFirst } from '../../../../core/workspaces/workspace-navigation';
import { WorkspaceService } from '../../../../core/workspaces/workspace.service';
import { dateOnlyFormat, toDateOnly } from '../../../../shared/date/date-only';
import { requiredText } from '../../../../shared/forms/required-text';
import { AvatarComponent } from '../../../../shared/ui/avatar/avatar.component';
import { ConfirmationDialogService } from '../../../../shared/ui/confirmation-dialog/confirmation-dialog.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { SettingActionComponent } from '../../../../shared/ui/setting-action/setting-action.component';
import { MembershipsApi, TeamKind } from '../../data-access/memberships.api';
import { SessionsApi } from '../../data-access/sessions.api';

// Same limit as the API (AppUser.MaxDisplayNameLength).
const nameMaxLength = 120;

// A place the account works, as one row of "Where you work".
interface Workplace {
  readonly url: string;
  readonly icon: string;
  // The venue or event name; the admin portal row shows its translated title instead.
  readonly name?: string;
  readonly roleKey: string;
  readonly detail?: string;
  // Venue and event teams can be left; the platform admin role is granted by another admin.
  readonly team?: { readonly kind: TeamKind; readonly id: string; readonly owner: boolean };
}

// Profile (plan 16.7.1): who is signed in, where the account works (with leaving a team, plan 16.9),
// the name, the preferences of this device and signing out (plan 16.8). It is also the start page of
// an account without memberships, which learns here how access is granted: event creation starts at
// the venue (plan 7.1), so organizers get access through an invitation link and venue owners when the
// platform connects their venue.
@Component({
  selector: 'app-profile-page',
  imports: [
    AvatarComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatMenuModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    ReactiveFormsModule,
    RouterLink,
    SettingActionComponent,
    TranslocoDirective,
  ],
  templateUrl: './profile.page.html',
  styleUrl: './profile.page.scss',
})
export class ProfilePage {
  private readonly auth = inject(AuthService);
  private readonly confirmation = inject(ConfirmationDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly language = inject(LanguageService);
  private readonly membershipsApi = inject(MembershipsApi);
  private readonly notification = inject(NotificationService);
  private readonly sessionsApi = inject(SessionsApi);
  private readonly theme = inject(ThemeService);
  private readonly transloco = inject(TranslocoService);
  private readonly workspaces = inject(WorkspaceService);

  protected readonly user = this.auth.user;
  // Until the account has a name (/login/name), the email stands in for it.
  protected readonly name = computed(() => {
    const user = this.user();
    return user ? (user.displayName ?? user.email) : '';
  });

  // Always loaded fresh: the list must be current, and a reload after leaving a team also updates the
  // navigation and the workspace switcher (they follow WorkspaceService.loaded).
  protected readonly memberships = rxResource({ stream: () => this.workspaces.memberships(true) });
  protected readonly workplaces = computed((): readonly Workplace[] => {
    if (!this.memberships.hasValue()) {
      return [];
    }
    const { admin, venues, events } = this.memberships.value();
    const format = dateOnlyFormat(this.language.active(), 'medium');
    return [
      ...(admin ? [{ url: '/admin', icon: 'admin_panel_settings', roleKey: 'workspace.roles.admin' }] : []),
      ...venues.map(({ id, name, city, role }): Workplace => ({
        url: `/venues/${id}`,
        icon: 'storefront',
        name,
        roleKey: `workspace.roles.${role}`,
        detail: city || undefined,
        team: { kind: 'venue', id, owner: role === 'owner' },
      })),
      ...upcomingFirst(events, toDateOnly(new Date())).map(({ id, name, date, role }): Workplace => ({
        url: `/events/${id}`,
        icon: 'event',
        name,
        roleKey: `workspace.roles.${role}`,
        detail: format.format(new Date(date)),
        team: { kind: 'event', id, owner: role === 'owner' },
      })),
    ];
  });
  // The url of the row whose team is being left.
  protected readonly leaving = signal<string | null>(null);

  protected readonly nameMaxLength = nameMaxLength;
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [requiredText, Validators.maxLength(nameMaxLength)] }),
  });
  protected readonly savingName = signal(false);

  protected readonly languages = this.language.languages;
  protected readonly activeLanguage = this.language.active;
  protected readonly themeOptions = themeOptions;
  protected readonly themePreference = this.theme.preference;

  protected readonly signingOut = signal(false);
  protected readonly signingOutOthers = signal(false);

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

  // An owner may leave only while another owner remains; the API explains it otherwise, and the
  // confirmation already says so to owners.
  protected leave(workplace: Workplace): void {
    const { team, name } = workplace;
    if (!team || this.leaving()) return;

    const t = (key: string) => this.transloco.translate(`account.leave.${key}`, { name });
    const message = team.owner ? `${t(`${team.kind}Message`)} ${t('ownerNote')}` : t(`${team.kind}Message`);
    this.confirmation
      .confirm({ title: t('title'), message, confirmLabel: t('confirm'), tone: 'danger' })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.leaving.set(workplace.url);
          return this.membershipsApi.leave(team.kind, team.id).pipe(finalize(() => this.leaving.set(null)));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.notification.success(t('done'));
          this.memberships.reload();
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  protected setLanguage(language: AppLanguage): void {
    this.language.select(language);
  }

  protected setTheme(preference: ThemePreference): void {
    this.theme.setPreference(preference);
  }

  // Leaves the page: the API ends the session and redirects to the public start page.
  protected signOut(): void {
    if (this.signingOut()) return;

    this.signingOut.set(true);
    this.auth.signOut();
  }

  // For a device left signed in somewhere; this one stays signed in.
  protected signOutOthers(): void {
    if (this.signingOutOthers()) return;

    const t = (key: string) => this.transloco.translate(`account.signOutOthers.${key}`);
    this.confirmation
      .confirm({ title: t('title'), message: t('message'), confirmLabel: t('confirm'), tone: 'danger' })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.signingOutOthers.set(true);
          return this.sessionsApi.revokeOthers().pipe(finalize(() => this.signingOutOthers.set(false)));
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
