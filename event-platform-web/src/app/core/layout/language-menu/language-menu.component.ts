import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { TranslocoDirective } from '@jsverse/transloco';
import { AppLanguage } from '../../i18n/i18n.config';
import { LanguageService } from '../../i18n/language.service';

// The language choice: a button with the active language that opens the list of languages. On every
// page without an account (public site, sign-in, error page, the staff header), so the language can be
// changed before signing in, and in the signed-in header; on a phone that header moves it into the
// account menu. The profile also holds it.
@Component({
  selector: 'app-language-menu',
  imports: [MatButtonModule, MatIconModule, MatMenuModule, TranslocoDirective],
  templateUrl: './language-menu.component.html',
  styleUrl: './language-menu.component.scss',
})
export class LanguageMenuComponent {
  private readonly language = inject(LanguageService);

  protected readonly languages = this.language.languages;
  protected readonly activeLanguage = this.language.active;
  protected readonly activeLanguageLabel = computed(() => this.languages.find(({ code }) => code === this.activeLanguage())?.label ?? '');

  protected select(language: AppLanguage): void {
    this.language.select(language);
  }
}
