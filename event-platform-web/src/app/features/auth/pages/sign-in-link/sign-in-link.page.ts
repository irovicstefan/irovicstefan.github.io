import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { catchError, of } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { afterSignIn } from '../../after-sign-in';
import { SignInApi } from '../../data-access/sign-in.api';
import { signInProblem } from '../../sign-in-problem';

type SignInProblem = ReturnType<typeof signInProblem>;

// Problems after which the same link cannot work: only a new code helps.
const finalProblems = new Set(['SIGN_IN_LINK_INVALID', 'ACCOUNT_DISABLED']);

// The link from the sign-in email (plan 16.8). Opening the page signs nobody in: the person confirms
// with a button, and only then the token goes to the API. Mail security scanners open links, and some
// run the page's script too, so an automatic post would let them use up the one-time link.
@Component({
  selector: 'app-sign-in-link-page',
  imports: [ErrorStateComponent, MatButtonModule, MatProgressSpinnerModule, RouterLink, TranslocoDirective],
  templateUrl: './sign-in-link.page.html',
  styleUrl: './sign-in-link.page.scss',
})
export class SignInLinkPage {
  private readonly api = inject(SignInApi);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly transloco = inject(TranslocoService);
  private readonly continueSignedIn = afterSignIn();

  // Bound from the query.
  readonly token = input<string>();

  // Who is signed in on this device now, if anyone: the link replaces that sign-in, so the page says so.
  private readonly session = rxResource({ stream: () => this.auth.loadSession().pipe(catchError(() => of(null))) });
  // "Name (email)", or only the email of an account that has no name yet.
  protected readonly currentAccount = computed(() => {
    const user = this.session.hasValue() ? this.session.value() : null;
    if (!user) return null;
    return user.displayName ? `${user.displayName} (${user.email})` : user.email;
  });

  protected readonly busy = signal(false);
  protected readonly failure = signal<SignInProblem | null>(null);
  protected readonly error = computed<SignInProblem | null>(() =>
    this.token() ? this.failure() : { message: this.transloco.translate('auth.problems.linkInvalid'), code: 'SIGN_IN_LINK_INVALID' },
  );
  // A lost connection or a limit can pass; a used or expired link cannot.
  protected readonly canConfirm = computed(() => !finalProblems.has(this.error()?.code ?? ''));

  protected confirm(): void {
    const token = this.token();
    if (this.busy() || !token) return;
    this.busy.set(true);
    this.failure.set(null);
    this.api
      .verifyLink(token)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        // Stays busy while the next page loads.
        next: (signedIn) => this.continueSignedIn(signedIn),
        error: (failure: unknown) => {
          this.failure.set(signInProblem(failure, this.transloco));
          this.busy.set(false);
        },
      });
  }
}
