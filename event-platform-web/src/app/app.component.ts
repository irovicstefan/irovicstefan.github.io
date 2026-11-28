import { DOCUMENT } from '@angular/common';
import { Component, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { languageStorageKey } from './core/i18n/i18n.config';
import { ThemeService } from './core/theme/theme.service';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  templateUrl: './app.component.html',
})
export class AppComponent {
  private readonly document = inject(DOCUMENT);
  private readonly transloco = inject(TranslocoService);
  private readonly activeLanguage = toSignal(this.transloco.langChanges$, {
    initialValue: this.transloco.getActiveLang(),
  });

  constructor() {
    // Instantiating the service applies the stored theme preference on startup.
    inject(ThemeService);

    // Keep <html lang> in sync for screen readers and hyphenation, and remember the choice.
    effect(() => {
      const language = this.activeLanguage();
      this.document.documentElement.lang = language;
      localStorage.setItem(languageStorageKey, language);
    });
  }
}
