import { Location } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { readNavigationFailure } from '../../../../core/http/navigation-error-handler';

interface ErrorMessageKeys {
  readonly title: string;
  readonly description: string;
}

// Shown for failed navigations (redirected by handleNavigationError) and unknown URLs
// (the wildcard route passes `data: { status: 404 }`).
@Component({
  imports: [MatButtonModule, MatIconModule, RouterLink, TranslocoDirective],
  selector: 'app-navigation-error-page',
  styleUrl: './navigation-error.page.scss',
  templateUrl: './navigation-error.page.html',
})
export class NavigationErrorPage {
  private readonly router = inject(Router);
  private readonly failure = readNavigationFailure(this.router.currentNavigation()?.extras.state ?? inject(Location).getState());

  // Bound from route data through withComponentInputBinding().
  readonly status = input<number>();

  protected readonly retrying = signal(false);
  protected readonly problem = this.failure.problem;
  // Retrying only makes sense when a navigation actually failed, not for an unknown URL.
  protected readonly canRetry = computed(() => this.status() === undefined);
  protected readonly messageKeys = computed(() => getMessageKeys(this.status() ?? this.failure.httpStatus));

  protected retry(): void {
    if (this.retrying()) {
      return;
    }

    this.retrying.set(true);
    void this.router.navigateByUrl(this.failure.retryUrl).finally(() => this.retrying.set(false));
  }
}

function getMessageKeys(httpStatus: number | null): ErrorMessageKeys {
  switch (httpStatus) {
    case 0:
      return { title: 'navigationError.networkTitle', description: 'navigationError.networkDescription' };
    case 401:
      return { title: 'navigationError.sessionTitle', description: 'navigationError.sessionDescription' };
    case 403:
      return { title: 'navigationError.accessDeniedTitle', description: 'navigationError.accessDeniedDescription' };
    case 404:
      return { title: 'navigationError.notFoundTitle', description: 'navigationError.notFoundDescription' };
    default:
      return { title: 'navigationError.genericTitle', description: 'navigationError.genericDescription' };
  }
}
