import { DOCUMENT } from '@angular/common';
import { Component, effect, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LanguageService } from './core/i18n/language.service';
import { ThemeService } from './core/theme/theme.service';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  templateUrl: './app.component.html',
})
export class AppComponent {
  private readonly document = inject(DOCUMENT);
  private readonly language = inject(LanguageService);

  constructor() {
    // Instantiating the service applies the stored theme preference on startup.
    inject(ThemeService);

    // Keep <html lang> in sync for screen readers, hyphenation and Intl formatting.
    effect(() => {
      this.document.documentElement.lang = this.language.active();
    });
  }
}
