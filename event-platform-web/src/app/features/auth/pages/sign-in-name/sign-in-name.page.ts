import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { catchError, finalize, map, of, switchMap } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { isAppPath } from '../../../../core/auth/sign-in-url';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { WorkspaceService } from '../../../../core/workspaces/workspace.service';
import { requiredText } from '../../../../shared/forms/required-text';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';

// Same limit as the API (AppUser.MaxDisplayNameLength).
const nameMaxLength = 120;

// After the first sign-in (plan 16.8): the name others see in teams and invitations. Required once, so
// teams show names; changed later in the profile.
@Component({
  selector: 'app-sign-in-name-page',
  imports: [
    ErrorStateComponent,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule,
    TranslocoDirective,
  ],
  templateUrl: './sign-in-name.page.html',
  styleUrl: './sign-in-name.page.scss',
})
export class SignInNamePage {
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly workspaces = inject(WorkspaceService);

  // Bound from the query: where the sign-in was asked from.
  readonly returnUrl = input<string>();

  protected readonly email = this.auth.user()?.email ?? '';
  protected readonly nameMaxLength = nameMaxLength;
  protected readonly form = new FormGroup({
    name: new FormControl(this.auth.user()?.displayName ?? '', {
      nonNullable: true,
      validators: [requiredText, Validators.maxLength(nameMaxLength)],
    }),
  });
  protected readonly saving = signal(false);
  protected readonly error = signal<{ readonly message: string; readonly traceId?: string } | null>(null);

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;

    this.error.set(null);
    this.saving.set(true);
    const returnUrl = this.returnUrl();
    this.auth
      .setDisplayName(this.form.controls.name.value.trim())
      .pipe(
        switchMap(() => (isAppPath(returnUrl) ? of(returnUrl) : this.workspaces.homeUrl().pipe(catchError(() => of('/account'))))),
        map((url) => this.router.parseUrl(url)),
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (url) => void this.router.navigateByUrl(url, { replaceUrl: true }),
        error: (failure: unknown) => {
          const problem = getApiProblemDetails(failure);
          this.error.set({
            message: problem?.detail || this.transloco.translate('navigationError.genericDescription'),
            traceId: problem?.traceId,
          });
        },
      });
  }
}
