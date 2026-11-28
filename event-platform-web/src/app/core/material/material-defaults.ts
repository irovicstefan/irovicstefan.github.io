import { DestroyRef, EnvironmentProviders, Provider, inject, provideEnvironmentInitializer } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DateAdapter, provideNativeDateAdapter } from '@angular/material/core';
import { MatDialog } from '@angular/material/dialog';
import { MAT_FORM_FIELD_DEFAULT_OPTIONS } from '@angular/material/form-field';
import { MatIconRegistry } from '@angular/material/icon';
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
    { provide: MatPaginatorIntl, useClass: TranslatedPaginatorIntl },
    // Datepicker and timepicker format dates, month names and the first day of the week
    // with Intl in the active UI language.
    provideNativeDateAdapter(),
    // A route-level MatDialog creates dialog content in this injector, so dialogs opened from
    // pages see the defaults above (outline fields, date adapter, translated paginator).
    MatDialog,
    provideEnvironmentInitializer(() => {
      // Set on the root registry, so icons also render in content created by root services
      // (snackbars, dialogs opened by shared services).
      inject(MatIconRegistry).setDefaultFontSetClass('material-symbols-outlined', 'mat-ligature-font');

      const dateAdapter = inject(DateAdapter);
      inject(TranslocoService)
        .langChanges$.pipe(takeUntilDestroyed(inject(DestroyRef)))
        .subscribe((language) => dateAdapter.setLocale(language));
    }),
  ];
}
