import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, ElementRef, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { ActivatedRoute, RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { combineLatest, map } from 'rxjs';
import { AppHeaderComponent } from '../app-header/app-header.component';
import { readPreference, writePreference } from '../../storage/preference-storage';
import { WorkspaceService } from '../../workspaces/workspace.service';
import { PortalNavigation } from '../navigation.types';
import { SideNavigationComponent } from '../side-navigation/side-navigation.component';

const compactQuery = '(max-width: 59.99rem)';
const navigationExpandedStorageKey = 'event-platform-navigation-expanded';

// Layout of the signed-in portals: header, primary navigation and main content.
// Owns the Material sidenav, the responsive mode and the expanded/collapsed state.
// Desktop: persistent navigation that collapses to an icon rail. Compact: overlay drawer.
// The desktop sidenav uses disableClose: Material closes a drawer on Escape in every mode, which
// would hide the persistent navigation with no way to reopen it.
@Component({
  selector: 'app-shell',
  imports: [AppHeaderComponent, MatSidenavModule, RouterOutlet, SideNavigationComponent, TranslocoDirective],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.scss',
})
export class AppShellComponent {
  private readonly breakpointObserver = inject(BreakpointObserver);
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');
  private readonly route = inject(ActivatedRoute);

  // Bound from route data through withComponentInputBinding().
  readonly navigation = input.required<PortalNavigation>();
  readonly portalName = input<string>();

  protected readonly isCompact = toSignal(this.breakpointObserver.observe(compactQuery).pipe(map(({ matches }) => matches)), {
    initialValue: this.breakpointObserver.isMatched(compactQuery),
  });
  protected readonly navigationExpanded = signal(readNavigationExpanded());

  // Root URL of this portal (/admin, /venues/:id, /events/:id): the URL of the route that mounts
  // the shell. Observed, because the shell is reused when only the venue or event ID changes.
  protected readonly portalUrl = toSignal(
    combineLatest(this.route.pathFromRoot.map(({ url }) => url)).pipe(
      map((urls) => `/${urls.flatMap((segments) => segments.map(({ path }) => path)).join('/')}`),
    ),
    { requireSync: true },
  );

  private readonly workspaces = inject(WorkspaceService);
  // A failed membership load only hides the back link; the portal itself still works.
  private readonly backLinkResource = rxResource({
    params: () => this.portalUrl(),
    stream: ({ params }) => this.workspaces.backLink(params),
  });
  protected readonly backLink = computed(() => (this.backLinkResource.hasValue() ? this.backLinkResource.value() : undefined));

  constructor() {
    effect(() => this.workspaces.remember(this.portalUrl()));
  }
  protected readonly isRail = computed(() => !this.isCompact() && !this.navigationExpanded());

  protected toggleNavigation(sidenav: MatSidenav): void {
    if (this.isCompact()) {
      void sidenav.toggle();
      return;
    }

    const expanded = !this.navigationExpanded();
    this.navigationExpanded.set(expanded);
    writePreference(navigationExpandedStorageKey, String(expanded));
  }

  protected closeNavigationOnCompact(sidenav: MatSidenav): void {
    if (this.isCompact()) {
      void sidenav.close();
    }
  }

  // A plain href="#main-content" would resolve against <base href> and reload the start page.
  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }
}

function readNavigationExpanded(): boolean {
  return readPreference(navigationExpandedStorageKey) !== 'false';
}
