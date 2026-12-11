import { Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { AccountMenuComponent } from '../account-menu/account-menu.component';
import { ContextSwitcherComponent } from '../context-switcher/context-switcher.component';
import { LanguageMenuComponent } from '../language-menu/language-menu.component';
import { ThemeMenuComponent } from '../theme-menu/theme-menu.component';
import { ContextSwitcher } from '../navigation.types';

// Top bar of the app: navigation toggle, product link to the start page ("/"), the workspace switcher
// (every place the account works; it selects what the side navigation points to) and the account
// menu, which also holds the theme and language. Staff pages (no account) show a fixed title instead
// of the switcher and the theme and language buttons instead of the account menu.
// Add other controls only with real behavior.
@Component({
  selector: 'app-header',
  imports: [
    AccountMenuComponent,
    ContextSwitcherComponent,
    LanguageMenuComponent,
    MatButtonModule,
    MatIconModule,
    RouterLink,
    ThemeMenuComponent,
    TranslocoDirective,
  ],
  templateUrl: './app-header.component.html',
  styleUrl: './app-header.component.scss',
})
export class AppHeaderComponent {
  // Every signed-in page shows the navigation toggle; staff pages (one screen, no account) do not.
  readonly showNavigationToggle = input(true);
  // Staff links (reception, kitchen) use the header without an account: no account menu, and the
  // product name is not a link into the signed-in area.
  readonly signedIn = input(true);
  readonly compact = input(false);
  readonly navigationExpanded = input(false);
  // A fixed title next to the product name, for pages without the switcher (staff links).
  readonly portalTitleKey = input<string>();
  readonly contextSwitcher = input<ContextSwitcher>();
  readonly navigationToggle = output<void>();
  // The owner reloads the switcher's items, so the list is current while the menu is open.
  readonly contextSwitcherOpened = output<void>();

  protected readonly toggleIcon = computed(() => {
    if (this.compact()) {
      return 'menu';
    }
    return this.navigationExpanded() ? 'dock_to_left' : 'dock_to_right';
  });
  protected readonly toggleLabelKey = computed(() => {
    if (this.compact()) {
      return 'header.openNavigation';
    }
    return this.navigationExpanded() ? 'header.collapseNavigation' : 'header.expandNavigation';
  });
}
