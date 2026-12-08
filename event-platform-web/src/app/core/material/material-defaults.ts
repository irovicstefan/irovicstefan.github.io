import { Dialog } from '@angular/cdk/dialog';
import { DestroyRef, EnvironmentProviders, Provider, inject, provideEnvironmentInitializer } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DateAdapter, provideNativeDateAdapter } from '@angular/material/core';
import { MatDialog } from '@angular/material/dialog';
import { MAT_FORM_FIELD_DEFAULT_OPTIONS } from '@angular/material/form-field';
import { MatIconRegistry } from '@angular/material/icon';
import { MAT_PROGRESS_SPINNER_DEFAULT_OPTIONS } from '@angular/material/progress-spinner';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { DomSanitizer } from '@angular/platform-browser';
import { TranslocoService } from '@jsverse/transloco';
import { TranslatedPaginatorIntl } from './translated-paginator-intl';

const iconNamePattern = /^[a-z0-9_]+$/;
const registriesWithIcons = new WeakSet<MatIconRegistry>();

// Icons are Material Symbols (outlined, weight 400) as individual SVG files, copied to /icons by
// angular.json. <mat-icon svgIcon="group"> loads only the icons a page shows (about 1 kB each,
// cached by the browser) instead of a multi-megabyte icon font. Registered on the root registry,
// so icons also render in snackbars and dialogs opened by root services.
function registerIcons(registry: MatIconRegistry, sanitizer: DomSanitizer): void {
  if (registriesWithIcons.has(registry)) {
    return;
  }
  registriesWithIcons.add(registry);
  // MatIconRegistry requires a trusted resource URL. This is safe: the name must match
  // iconNamePattern, so the URL is always a same-origin file under /icons.
  registry.addSvgIconResolver((name, namespace) =>
    !namespace && iconNamePattern.test(name) ? sanitizer.bypassSecurityTrustResourceUrl(`icons/${name}.svg`) : null,
  );
}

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
    // The spinner of a progress button (<mat-spinner progressIndicator />) fits the button's label;
    // Material's default of 100px would cover the page. Other spinners set their diameter.
    { provide: MAT_PROGRESS_SPINNER_DEFAULT_OPTIONS, useValue: { diameter: 16 } },
    // Datepicker and timepicker format dates, month names and the first day of the week
    // with Intl in the active UI language.
    provideNativeDateAdapter(),
    // Dialogs opened from pages must see the defaults above (outline fields, date adapter,
    // translated paginator). MatDialog delegates to the CDK Dialog, which creates the content
    // in its own injector; both are provided here so that injector is this route, not the root.
    Dialog,
    MatDialog,
    provideEnvironmentInitializer(() => {
      registerIcons(inject(MatIconRegistry), inject(DomSanitizer));

      const dateAdapter = inject(DateAdapter);
      inject(TranslocoService)
        .langChanges$.pipe(takeUntilDestroyed(inject(DestroyRef)))
        .subscribe((language) => dateAdapter.setLocale(language));
    }),
  ];
}
