import { isDevMode } from '@angular/core';
import { TranslocoLoader, Translation, provideTransloco, provideTranslocoScope } from '@jsverse/transloco';
import { readPreference } from '../storage/preference-storage';

// UI languages. Codes are BCP 47 tags and are also written to <html lang>.
export const supportedLanguages = [
  { code: 'sr-Latn', label: 'Srpski' },
  { code: 'en', label: 'English' },
] as const;

export type AppLanguage = (typeof supportedLanguages)[number]['code'];

export const fallbackLanguage: AppLanguage = 'en';
export const languageStorageKey = 'event-platform-language';

// Browser languages that are best served by Serbian Latin while it is the only regional language.
const serbianLatinBrowserLanguages = new Set(['sr', 'hr', 'bs', 'sh', 'cnr']);

const loaders: Record<AppLanguage, () => Promise<Translation>> = {
  'sr-Latn': () => import('./translations/sr-Latn').then(({ default: translation }) => translation),
  en: () => import('./translations/en').then(({ default: translation }) => translation),
};

export class AppTranslocoLoader implements TranslocoLoader {
  getTranslation(language: string): Promise<Translation> {
    return loaders[isAppLanguage(language) ? language : fallbackLanguage]();
  }
}

export function provideAppI18n() {
  return provideTransloco({
    config: {
      availableLangs: supportedLanguages.map(({ code }) => code),
      defaultLang: getInitialLanguage(),
      fallbackLang: fallbackLanguage,
      missingHandler: { useFallbackTranslation: true },
      reRenderOnLangChange: true,
      prodMode: !isDevMode(),
    },
    loader: AppTranslocoLoader,
  });
}

export type FeatureTranslationLoader = Record<AppLanguage, () => Promise<Translation>>;

// Lazily loads a feature's own catalog. Register in the feature's route `providers`;
// keys are then available as `<scope>.<key>`, e.g. `designSystem.page.title`.
export function provideFeatureTranslations(scope: string, loader: FeatureTranslationLoader) {
  return provideTranslocoScope({ scope, loader });
}

export function isAppLanguage(language: string | null | undefined): language is AppLanguage {
  return supportedLanguages.some(({ code }) => code === language);
}

function getInitialLanguage(): AppLanguage {
  const storedLanguage = readPreference(languageStorageKey);
  if (isAppLanguage(storedLanguage)) {
    return storedLanguage;
  }

  return matchBrowserLanguage() ?? fallbackLanguage;
}

function matchBrowserLanguage(): AppLanguage | null {
  for (const tag of navigator.languages ?? [navigator.language]) {
    const primary = tag.toLowerCase().split('-')[0];
    if (primary === 'en') {
      return 'en';
    }
    if (serbianLatinBrowserLanguages.has(primary)) {
      return 'sr-Latn';
    }
  }

  return null;
}
