import { Component, computed, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { AppLanguage, supportedLanguages } from '../../i18n/i18n.config';
import { ThemePreference, ThemeService } from '../../theme/theme.service';

// Top bar of the portals: navigation toggle, product home link, current portal and the
// global preferences (language, theme). Add other controls only with real behavior.
@Component({
  selector: 'app-header',
  imports: [MatButtonModule, MatIconModule, MatMenuModule, RouterLink, TranslocoDirective],
  templateUrl: './app-header.component.html',
  styleUrl: './app-header.component.scss',
})
export class AppHeaderComponent {
  private readonly theme = inject(ThemeService);
  private readonly transloco = inject(TranslocoService);

  readonly compact = input.required<boolean>();
  readonly navigationExpanded = input.required<boolean>();
  readonly portalTitleKey = input.required<string>();
  readonly navigationToggle = output<void>();

  protected readonly languages = supportedLanguages;
  protected readonly activeLanguage = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });
  protected readonly activeLanguageLabel = computed(() => this.languages.find(({ code }) => code === this.activeLanguage())?.label ?? '');

  protected readonly themePreference = this.theme.preference;
  protected readonly themeOptions = [
    { preference: 'light', labelKey: 'header.themeLight', icon: 'light_mode' },
    { preference: 'dark', labelKey: 'header.themeDark', icon: 'dark_mode' },
    { preference: 'system', labelKey: 'header.themeSystem', icon: 'contrast' },
  ] as const satisfies readonly { preference: ThemePreference; labelKey: string; icon: string }[];
  protected readonly themeIcon = computed(() => this.themeOptions.find(({ preference }) => preference === this.themePreference())?.icon);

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
    this.transloco.setActiveLang(language);
  }

  protected setTheme(preference: ThemePreference): void {
    this.theme.setPreference(preference);
  }
}
