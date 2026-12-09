import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, DestroyRef, ElementRef, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { NavigationEnd, PRIMARY_OUTLET, Router, RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { filter, map, startWith } from 'rxjs';
import { dateOnlyFormat, toDateOnly } from '../../../shared/date/date-only';
import { LanguageService } from '../../i18n/language.service';
import { readPreference, writePreference } from '../../storage/preference-storage';
import { WorkspaceService } from '../../workspaces/workspace.service';
import { WorkspacePlace } from '../../workspaces/workspace.types';
import { WorkspaceContext, contextSwitcher, navigationSections, placeOf } from '../../workspaces/workspace-navigation';
import { AppHeaderComponent } from '../app-header/app-header.component';
import { AppNavigation } from '../navigation.types';
import { SideNavigationComponent } from '../side-navigation/side-navigation.component';

const compactQuery = '(max-width: 59.99rem)';
const navigationExpandedStorageKey = 'event-platform-navigation-expanded';

// Layout of the whole signed-in area (plan 16.7.2): header, side navigation and main content. One
// instance for every portal and the profile, so moving between them keeps the
// navigation in place. Builds the navigation sections and the header switcher from the account's
// memberships and the current page. Owns the Material sidenav, the responsive mode and the
// expanded/collapsed state. Desktop: persistent navigation that collapses to an icon rail.
// Compact: overlay drawer. The desktop sidenav uses disableClose: Material closes a drawer on Escape
// in every mode, which would hide the persistent navigation with no way to reopen it.
@Component({
  selector: 'app-shell',
  imports: [AppHeaderComponent, MatSidenavModule, RouterOutlet, SideNavigationComponent, TranslocoDirective],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.scss',
})
export class AppShellComponent {
  private readonly breakpointObserver = inject(BreakpointObserver);
  private readonly destroyRef = inject(DestroyRef);
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');
  private readonly router = inject(Router);
  private readonly workspaces = inject(WorkspaceService);
  private readonly language = inject(LanguageService);

  // Bound from route data through withComponentInputBinding().
  readonly navigation = input.required<AppNavigation>();

  protected readonly isCompact = toSignal(this.breakpointObserver.observe(compactQuery).pipe(map(({ matches }) => matches)), {
    initialValue: this.breakpointObserver.isMatched(compactQuery),
  });
  protected readonly navigationExpanded = signal(readNavigationExpanded());
  protected readonly isRail = computed(() => !this.isCompact() && !this.navigationExpanded());

  // The current page: its place and the name of the workspace its portal route resolved (`workspace`).
  private readonly page = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      startWith(null),
      map(() => readPage(this.router)),
    ),
    { requireSync: true },
  );
  protected readonly place = computed(() => this.page().place, { equal: samePlace });

  private readonly context = computed((): WorkspaceContext => ({
    memberships: this.workspaces.loaded(),
    place: this.place(),
    placeName: this.page().name,
    // Read again on every page; it changes only with the place (see WorkspaceService.remember).
    lastUsed: this.workspaces.lastUsed(),
    today: toDateOnly(new Date()),
  }));
  protected readonly sections = computed(() => navigationSections(this.navigation(), this.context()));
  protected readonly contextSwitcher = computed(() => {
    const format = dateOnlyFormat(this.language.active(), 'medium');
    return contextSwitcher(this.context(), (date) => format.format(new Date(date)));
  });
  protected readonly activeKind = computed(() => this.place()?.kind);

  constructor() {
    // A failed load only leaves the other sections out; the current portal keeps its section.
    this.reloadMemberships(false);
    effect(() => this.workspaces.remember(this.place()));
  }

  // The menu lists current places, e.g. a venue added since the page was loaded.
  protected reloadMemberships(refresh = true): void {
    this.workspaces
      .memberships(refresh)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => undefined });
  }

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

function readPage(router: Router) {
  const { root, url } = router.routerState.snapshot;
  let name: string | undefined;
  for (let route = root.firstChild; route; route = route.firstChild) {
    name = (route.data['workspace'] as { readonly name: string } | undefined)?.name ?? name;
  }
  const segments = router.parseUrl(url).root.children[PRIMARY_OUTLET]?.segments ?? [];
  return { place: placeOf(segments.map(({ path }) => path)), name };
}

function samePlace(a: WorkspacePlace | undefined, b: WorkspacePlace | undefined): boolean {
  return a?.kind === b?.kind && placeId(a) === placeId(b);
}

function placeId(place: WorkspacePlace | undefined): string | undefined {
  return place && 'id' in place ? place.id : undefined;
}

function readNavigationExpanded(): boolean {
  return readPreference(navigationExpandedStorageKey) !== 'false';
}
