import { provideFeatureTranslations } from '../i18n/i18n.config';

// The "eventDraft" texts, for the route groups that open the event draft dialog.
export function provideEventDraftTranslations() {
  return provideFeatureTranslations('eventDraft', {
    en: () => import('./i18n/en').then(({ default: translation }) => translation),
    'sr-Latn': () => import('./i18n/sr-Latn').then(({ default: translation }) => translation),
  });
}
