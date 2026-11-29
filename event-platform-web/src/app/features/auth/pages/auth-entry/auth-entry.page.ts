import { Component, computed, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { AuthService } from '../../../../core/auth/auth.service';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';

const errorKeys: Readonly<Record<string, string>> = {
  AUTH_CANCELLED: 'auth.errors.cancelled',
  AUTH_UNAVAILABLE: 'auth.errors.unavailable',
  EMAIL_UNVERIFIED: 'auth.errors.unverified',
  ACCOUNT_DISABLED: 'auth.errors.disabled',
};

@Component({
  selector: 'app-auth-entry-page',
  imports: [ErrorStateComponent, MatButtonModule, RouterLink, TranslocoDirective],
  templateUrl: './auth-entry.page.html',
  styleUrl: './auth-entry.page.scss',
})
export class AuthEntryPage {
  private readonly auth = inject(AuthService);

  readonly mode = input.required<'login' | 'register' | 'forgot'>();
  readonly code = input<string>();
  readonly returnUrl = input<string>();

  protected readonly loginUrl = computed(() => this.auth.loginUrl(this.returnUrl(), this.mode() === 'register'));
  protected readonly errorKey = computed(() => {
    const code = this.code();
    return code ? (Object.hasOwn(errorKeys, code) ? errorKeys[code] : 'auth.errors.failed') : null;
  });
}
