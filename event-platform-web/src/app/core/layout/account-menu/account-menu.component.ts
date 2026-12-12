import { Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { AvatarComponent } from '../../../shared/ui/avatar/avatar.component';
import { AuthService } from '../../auth/auth.service';
import { AppLanguage } from '../../i18n/i18n.config';
import { LanguageService } from '../../i18n/language.service';
import { ThemePreference, ThemeService, themeOptions } from '../../theme/theme.service';

// The signed-in account in the header: its initials open a menu with who is signed in, the profile and
// signing out. On a phone (`preferences`) it also holds the theme and the language, which have their
// own header buttons on wider screens.
@Component({
  selector: 'app-account-menu',
  imports: [AvatarComponent, MatButtonModule, MatDividerModule, MatIconModule, MatMenuModule, RouterLink, TranslocoDirective],
  templateUrl: './account-menu.component.html',
  styleUrl: './account-menu.component.scss',
})
export class AccountMenuComponent {
  private readonly auth = inject(AuthService);
  private readonly language = inject(LanguageService);
  private readonly theme = inject(ThemeService);

  readonly preferences = input(false, { transform: booleanAttribute });

  protected readonly user = this.auth.user;
  // Until the account has a name (/login/name), the email stands in for it.
  protected readonly name = computed(() => {
    const user = this.user();
    return user ? (user.displayName ?? user.email) : '';
  });

  protected readonly themeOptions = themeOptions;
  protected readonly themePreference = this.theme.preference;
  protected readonly activeTheme = this.theme.option;

  protected readonly languages = this.language.languages;
  protected readonly activeLanguage = this.language.active;
  protected readonly activeLanguageLabel = computed(() => this.languages.find(({ code }) => code === this.activeLanguage())?.label ?? '');

  protected setTheme(preference: ThemePreference): void {
    this.theme.setPreference(preference);
  }

  protected setLanguage(language: AppLanguage): void {
    this.language.select(language);
  }

  protected signOut(): void {
    this.auth.signOut();
  }
}
