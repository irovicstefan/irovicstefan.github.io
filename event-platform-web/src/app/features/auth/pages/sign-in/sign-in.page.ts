import { Component, DestroyRef, ElementRef, Injector, afterNextRender, computed, inject, input, signal, viewChild } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Subscription, finalize, interval } from 'rxjs';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { LanguageService } from '../../../../core/i18n/language.service';
import { emailAddress } from '../../../../shared/forms/email-address';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { afterSignIn } from '../../after-sign-in';
import { TurnstileComponent } from '../../components/turnstile/turnstile.component';
import { SignInApi } from '../../data-access/sign-in.api';
import { signInProblem } from '../../sign-in-problem';

type Step = 'email' | 'code';

// Sign-in without a password (plan 16.8): the email address, then the six-digit code from the email
// (the link in the same email signs in on its own, /login/verify). The first sign-in creates the
// account, so there is no separate registration. The answer to a code request is the same for every
// address; the API limits how often codes are sent and tried.
@Component({
  selector: 'app-sign-in-page',
  imports: [
    ErrorStateComponent,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule,
    TranslocoDirective,
    TurnstileComponent,
  ],
  templateUrl: './sign-in.page.html',
  styleUrl: './sign-in.page.scss',
})
export class SignInPage {
  private readonly api = inject(SignInApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly transloco = inject(TranslocoService);
  private readonly continueSignedIn = afterSignIn();
  private readonly turnstile = viewChild(TurnstileComponent);
  private readonly codeInput = viewChild<ElementRef<HTMLInputElement>>('codeInput');
  private readonly emailInput = viewChild<ElementRef<HTMLInputElement>>('emailInput');
  private countdown: Subscription | null = null;

  // Bound from the query: where to go after signing in (e.g. back to an invitation).
  readonly returnUrl = input<string>();

  protected readonly options = rxResource({ stream: () => this.api.options() });
  protected readonly siteKey = computed(() => (this.options.hasValue() ? this.options.value().turnstileSiteKey : null));
  protected readonly turnstileAction = computed(() => (this.options.hasValue() ? this.options.value().turnstileAction : ''));
  private readonly language = inject(LanguageService);
  protected readonly turnstileLanguage = computed(() => (this.language.active() === 'sr-Latn' ? 'sr' : 'en'));
  protected readonly step = signal<Step>('email');
  protected readonly sentTo = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal<{ readonly message: string; readonly traceId?: string } | null>(null);
  protected readonly botToken = signal<string | null>(null);
  protected readonly secondsToResend = signal(0);
  // The address already had a fresh code (e.g. asked on another device); that code still works.
  protected readonly sentEarlier = signal(false);
  protected readonly emailForm = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, emailAddress] }),
  });
  protected readonly codeForm = new FormGroup({
    code: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/^\d{6}$/)] }),
  });
  protected readonly email = this.emailForm.controls.email;
  protected readonly code = this.codeForm.controls.code;
  // Without a site key there is no bot check; with one, its token is needed first (also to resend).
  protected readonly canRequest = computed(() => !this.busy() && (!this.siteKey() || !!this.botToken()));
  protected readonly canResend = computed(() => this.secondsToResend() === 0 && this.canRequest());

  protected requestCode(): void {
    this.email.markAsTouched();
    if (this.email.invalid || !this.canRequest()) return;
    // As the API stores it, so the person sees the address the code went to.
    this.send(this.email.value.trim().toLowerCase());
  }

  protected resend(): void {
    if (!this.canResend()) return;
    this.send(this.sentTo());
  }

  protected verify(): void {
    this.code.markAsTouched();
    if (this.code.invalid || this.busy()) return;

    this.error.set(null);
    this.busy.set(true);
    this.api
      .verifyCode(this.sentTo(), this.code.value)
      .pipe(
        finalize(() => this.busy.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (signedIn) => this.continueSignedIn(signedIn),
        error: (failure: unknown) => {
          this.error.set(signInProblem(failure, this.transloco));
          this.code.reset();
          this.focus(this.codeInput);
        },
      });
  }

  // Six digits typed or pasted are checked right away; spaces and dashes of a pasted code are dropped.
  protected onCodeInput(): void {
    const digits = this.code.value.replace(/\D/g, '').slice(0, 6);
    if (digits !== this.code.value) this.code.setValue(digits);
    if (digits.length === 6) this.verify();
  }

  protected changeEmail(): void {
    this.step.set('email');
    this.error.set(null);
    this.code.reset();
    this.focus(this.emailInput);
  }

  private send(email: string): void {
    this.error.set(null);
    this.busy.set(true);
    this.api
      .requestCode(email, this.returnUrl() ?? null, this.botToken())
      .pipe(
        finalize(() => {
          this.busy.set(false);
          // A Turnstile token works once.
          this.botToken.set(null);
          this.turnstile()?.reset();
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ resendAfterSeconds }) => this.showCodeStep(email, resendAfterSeconds, false),
        error: (failure: unknown) => {
          const problem = getApiProblemDetails(failure);
          // A code went out moments ago: it still works, so ask for it instead of failing.
          if (problem?.code === 'SIGN_IN_TOO_SOON') this.showCodeStep(email, problem.retryAfterSeconds ?? 60, true);
          else this.error.set(signInProblem(failure, this.transloco));
        },
      });
  }

  private showCodeStep(email: string, resendAfterSeconds: number, sentEarlier: boolean): void {
    this.sentTo.set(email);
    this.sentEarlier.set(sentEarlier);
    this.step.set('code');
    this.code.reset();
    this.startCountdown(resendAfterSeconds);
    this.focus(this.codeInput);
  }

  private startCountdown(seconds: number): void {
    this.countdown?.unsubscribe();
    this.secondsToResend.set(seconds);
    this.countdown = interval(1000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.secondsToResend.update((left) => Math.max(0, left - 1));
        if (this.secondsToResend() === 0) this.countdown?.unsubscribe();
      });
  }

  private focus(target: () => ElementRef<HTMLInputElement> | undefined): void {
    afterNextRender(() => target()?.nativeElement.focus(), { injector: this.injector });
  }
}
