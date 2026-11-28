import { Service, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslocoService } from '@jsverse/transloco';
import { writePreference } from '../storage/preference-storage';
import { AppLanguage, languageStorageKey, supportedLanguages } from './i18n.config';

// Active UI language and the user's explicit choice of it.
@Service()
export class LanguageService {
  private readonly transloco = inject(TranslocoService);

  readonly languages = supportedLanguages;
  readonly active = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });

  // Only an explicit choice is remembered; a language detected from the browser is not stored,
  // so it keeps following the browser until the user picks one.
  select(language: AppLanguage): void {
    this.transloco.setActiveLang(language);
    writePreference(languageStorageKey, language);
  }
}
