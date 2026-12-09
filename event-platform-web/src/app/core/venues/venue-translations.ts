import { provideFeatureTranslations } from '../i18n/i18n.config';

const catalogs = {
  en: () => import('./i18n/en').then(({ default: translation }) => translation),
  'sr-Latn': () => import('./i18n/sr-Latn').then(({ default: translation }) => translation),
};

// The "halls" and "venueProfile" texts, for the route groups that show halls or venue profiles. Kept
// out of the app-wide catalog, so pages without them (e.g. the guest page) do not load them.
export function provideVenueTranslations() {
  return [
    provideFeatureTranslations('halls', {
      en: () => catalogs.en().then(({ halls }) => halls),
      'sr-Latn': () => catalogs['sr-Latn']().then(({ halls }) => halls),
    }),
    provideFeatureTranslations('venueProfile', {
      en: () => catalogs.en().then(({ venueProfile }) => venueProfile),
      'sr-Latn': () => catalogs['sr-Latn']().then(({ venueProfile }) => venueProfile),
    }),
  ];
}
