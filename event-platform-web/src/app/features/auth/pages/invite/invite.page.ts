import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { catchError, finalize, map, of, switchMap } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { LanguageService } from '../../../../core/i18n/language.service';
import { WorkspaceService } from '../../../../core/workspaces/workspace.service';
import { dateOnlyFormat } from '../../../../shared/date/date-only';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { InvitationsApi } from '../../data-access/invitations.api';

// Invitation link (/invite/:token, plan 7.1, 16.9): explains the invitation, lets the visitor sign in or
// create an account (returning here), and accepting makes the account a member. Only the account with
// the invited address may accept it, so the page hints at that address and, for another account,
// offers to sign out and come back. A used, revoked or expired link explains what happened instead.
@Component({
  selector: 'app-invite-page',
  imports: [ErrorStateComponent, LoadingStateComponent, MatButtonModule, MatProgressSpinnerModule, RouterLink, TranslocoDirective],
  templateUrl: './invite.page.html',
  styleUrl: './invite.page.scss',
})
export class InvitePage {
  private readonly api = inject(InvitationsApi);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly language = inject(LanguageService);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly workspaces = inject(WorkspaceService);

  // Bound from the route.
  readonly token = input.required<string>();

  protected readonly invitation = rxResource({ params: () => this.token(), stream: ({ params }) => this.api.preview(params) });
  protected readonly problem = computed(() => getApiProblemDetails(this.invitation.error()));
  // Without a working session the page still explains the invitation and offers sign-in.
  protected readonly session = rxResource({ stream: () => this.auth.loadSession().pipe(catchError(() => of(null))) });
  protected readonly user = computed(() => this.session.value() ?? null);
  // The sign-in, and signing out to use another address, bring the person back here.
  protected readonly returnPath = computed(() => `/invite/${encodeURIComponent(this.token())}`);
  protected readonly signInQuery = computed(() => ({ returnUrl: this.returnPath() }));
  protected readonly logoutUrl = this.auth.logoutUrl;
  // Loading the session sets the antiforgery cookie that the sign-out form posts.
  protected readonly logoutToken = computed(() => (this.user() ? this.auth.logoutToken() : ''));
  protected readonly labels = computed(() => {
    const invitation = this.invitation.value();
    if (!invitation) return undefined;
    const locale = this.language.active();
    return {
      eventDate: invitation.eventDate ? dateOnlyFormat(locale).format(new Date(invitation.eventDate)) : '',
      expires: new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date(invitation.expiresAtUtc)),
    };
  });

  protected readonly accepting = signal(false);
  private readonly acceptError = signal<unknown>(null);
  protected readonly acceptProblem = computed(() => getApiProblemDetails(this.acceptError()));
  protected readonly hasAcceptError = computed(() => this.acceptError() !== null);

  protected accept(): void {
    if (this.accepting()) return;

    this.acceptError.set(null);
    this.accepting.set(true);
    this.api
      .accept(this.token())
      .pipe(
        // The new membership must be in the navigation and start page before the portal opens.
        switchMap((accepted) => this.workspaces.memberships(true).pipe(map(() => accepted))),
        finalize(() => this.accepting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ eventId, venueId }) => {
          this.notification.success(this.transloco.translate(venueId ? 'auth.invite.acceptedVenue' : 'auth.invite.accepted'));
          void this.router.navigate(venueId ? ['/venues', venueId] : ['/events', eventId]);
        },
        error: (error: unknown) => {
          // Used, revoked or expired meanwhile, or for another address: the reloaded preview explains it.
          const code = getApiProblemDetails(error)?.code;
          if (code === 'INVITATION_UNAVAILABLE' || code === 'INVITATION_WRONG_ACCOUNT') {
            this.invitation.reload();
          } else {
            this.acceptError.set(error);
          }
        },
      });
  }
}
