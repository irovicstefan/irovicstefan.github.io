import { Component, computed, inject, input, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { AuthService } from '../../auth/auth.service';
import { AppLanguage } from '../../i18n/i18n.config';
import { LanguageService } from '../../i18n/language.service';
import { ThemePreference, ThemeService } from '../../theme/theme.service';
import { ContextSwitcherComponent } from '../context-switcher/context-switcher.component';
import { ContextSwitcher } from '../navigation.types';

// Top bar of the app: navigation toggle, product link to the start page ("/"), the workspace switcher
// (every place the account works; it selects what the side navigation points to), global preferences
// (theme, language) and the account menu. Staff pages show a fixed title instead of the switcher.
// Add other controls only with real behavior.
@Component({
  selector: 'app-header',
  imports: [ContextSwitcherComponent, MatButtonModule, MatDividerModule, MatIconModule, MatMenuModule, RouterLink, TranslocoDirective],
  templateUrl: './app-header.component.html',
  styleUrl: './app-header.component.scss',
})
export class AppHeaderComponent {
  protected readonly auth = inject(AuthService);
  protected readonly logoutToken = signal('');
  private readonly theme = inject(ThemeService);
  private readonly language = inject(LanguageService);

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

  protected readonly languages = this.language.languages;
  protected readonly activeLanguage = this.language.active;
  protected readonly activeLanguageLabel = computed(() => this.languages.find(({ code }) => code === this.activeLanguage())?.label ?? '');

  protected readonly themePreference = this.theme.preference;
  protected readonly themeOptions = [
    { preference: 'light', labelKey: 'header.themeLight', icon: 'light_mode' },
    { preference: 'dark', labelKey: 'header.themeDark', icon: 'dark_mode' },
    { preference: 'system', labelKey: 'header.themeSystem', icon: 'contrast' },
  ] as const satisfies readonly { preference: ThemePreference; labelKey: string; icon: string }[];
  protected readonly themeIcon = computed(
    () => this.themeOptions.find(({ preference }) => preference === this.themePreference())?.icon ?? 'contrast',
  );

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

  protected setLanguage(language: AppLanguage): void {
    this.language.select(language);
  }

  protected setTheme(preference: ThemePreference): void {
    this.theme.setPreference(preference);
  }

  protected refreshLogoutToken(): void {
    this.logoutToken.set(this.auth.logoutToken());
  }
}
