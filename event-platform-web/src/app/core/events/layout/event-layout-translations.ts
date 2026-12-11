import { provideFeatureTranslations } from '../../i18n/i18n.config';

// The "eventLayout" texts, for the route groups that show an event's layout.
export function provideEventLayoutTranslations() {
  return provideFeatureTranslations('eventLayout', {
    en: () => import('./i18n/en').then(({ default: translation }) => translation),
    'sr-Latn': () => import('./i18n/sr-Latn').then(({ default: translation }) => translation),
  });
}
