import { DOCUMENT, Location } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { readNavigationFailure } from '../../../../core/http/navigation-error-handler';
import { LanguageMenuComponent } from '../../../../core/layout/language-menu/language-menu.component';
import { getErrorMessageKeys } from '../../navigation-error-messages';

// Shown for failed navigations (redirected by handleNavigationError) and unknown URLs
// (the wildcard route passes `data: { status: 404 }`). Heading and description are always
// translated; server details (status, code, trace ID) are listed as technical details.
@Component({
  imports: [LanguageMenuComponent, MatButtonModule, MatIconModule, MatProgressSpinnerModule, RouterLink, TranslocoDirective],
  selector: 'app-navigation-error-page',
  styleUrl: './navigation-error.page.scss',
  templateUrl: './navigation-error.page.html',
})
export class NavigationErrorPage {
  private readonly document = inject(DOCUMENT);
  private readonly failure = readNavigationFailure(inject(Router).currentNavigation()?.extras.state ?? inject(Location).getState());

  // Bound from route data through withComponentInputBinding().
  readonly status = input<number>();

  protected readonly retrying = signal(false);
  protected readonly problem = this.failure.problem;
  // Retrying only makes sense when a navigation actually failed, not for an unknown URL.
  protected readonly canRetry = computed(() => this.status() === undefined);
  protected readonly messageKeys = computed(() => getErrorMessageKeys(this.status() ?? this.failure.httpStatus));

  // A full page load: it also picks up a new deployment when the failure was a missing lazy chunk,
  // and a repeated failure shows a fresh error instead of being ignored as a same-URL navigation.
  protected retry(): void {
    if (this.retrying()) {
      return;
    }
    this.retrying.set(true);
    this.document.location.assign(this.failure.retryUrl);
  }
}
