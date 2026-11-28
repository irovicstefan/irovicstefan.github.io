import { DestroyRef, EnvironmentProviders, Provider, inject, provideEnvironmentInitializer } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DateAdapter, provideNativeDateAdapter } from '@angular/material/core';
import { MAT_FORM_FIELD_DEFAULT_OPTIONS } from '@angular/material/form-field';
import { MAT_ICON_DEFAULT_OPTIONS } from '@angular/material/icon';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { TranslocoService } from '@jsverse/transloco';
import { TranslatedPaginatorIntl } from './translated-paginator-intl';

// Application-wide Angular Material defaults.
//
// Register in the `providers` of each top-level lazy route group (portal shell, error page,
// design system) instead of app.config.ts: importing a Material token in the root bundle pulls
// that whole Material module into the initial download, which the lightweight guest page must avoid.
export function provideMaterialDefaults(): (Provider | EnvironmentProviders)[] {
  return [
    {
      provide: MAT_FORM_FIELD_DEFAULT_OPTIONS,
      useValue: { appearance: 'outline', subscriptSizing: 'dynamic' },
    },
    {
      provide: MAT_ICON_DEFAULT_OPTIONS,
      useValue: { fontSet: 'material-symbols-outlined' },
    },
    { provide: MatPaginatorIntl, useClass: TranslatedPaginatorIntl },
    // Datepicker and timepicker format dates, month names and the first day of the week
    // with Intl in the active UI language.
    provideNativeDateAdapter(),
    provideEnvironmentInitializer(() => {
      const dateAdapter = inject(DateAdapter);
      inject(TranslocoService)
        .langChanges$.pipe(takeUntilDestroyed(inject(DestroyRef)))
        .subscribe((language) => dateAdapter.setLocale(language));
    }),
  ];
}
