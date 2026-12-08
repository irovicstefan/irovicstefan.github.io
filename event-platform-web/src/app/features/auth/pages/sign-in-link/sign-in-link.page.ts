import { Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { afterSignIn } from '../../after-sign-in';
import { SignInApi } from '../../data-access/sign-in.api';
import { signInProblem } from '../../sign-in-problem';

// The link from the sign-in email (plan 16.8). Opening the page does not sign in; the page posts the
// token to the API, so mail scanners that open links do not use it up.
@Component({
  selector: 'app-sign-in-link-page',
  imports: [ErrorStateComponent, LoadingStateComponent, MatButtonModule, RouterLink, TranslocoDirective],
  templateUrl: './sign-in-link.page.html',
  styleUrl: './sign-in-link.page.scss',
})
export class SignInLinkPage implements OnInit {
  private readonly api = inject(SignInApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly transloco = inject(TranslocoService);
  private readonly continueSignedIn = afterSignIn();

  // Bound from the query.
  readonly token = input<string>();

  protected readonly error = signal<{ readonly message: string; readonly traceId?: string } | null>(null);

  ngOnInit(): void {
    const token = this.token();
    if (!token) {
      this.error.set({ message: this.transloco.translate('auth.problems.linkInvalid') });
      return;
    }
    this.api
      .verifyLink(token)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (signedIn) => this.continueSignedIn(signedIn),
        error: (failure: unknown) => this.error.set(signInProblem(failure, this.transloco)),
      });
  }
}
