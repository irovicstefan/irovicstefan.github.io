# Architecture

How the Event Platform web app is structured and why. The binding rules are in `../AGENTS.md`; this document explains them and shows the recipes. Product context: `../../EVENT_PLATFORM_PRODUCT_AND_BUSINESS_PLAN.md` (Serbian), especially chapters 5, 8, 9 and 16.

## Portals

One Angular application serves all user groups. The URLs mirror the API surfaces from the plan (16.5).

| URL | Users | Feature folder | API surface |
|---|---|---|---|
| `/admin` | platform operators | `features/admin` | `/api/admin/...` |
| `/venues/:venueId` | venue owner, coordinator, staff | `features/venue` | `/api/venues/{venueId}/...` |
| `/events/:eventId` | organizers and collaborators | `features/event` | `/api/events/{eventId}/...` |
| guest page (planned) | guests, no account | own lightweight route group | `/api/public/events/{publicToken}/...` |
| `/design-system` | developers | `features/design-system` | none |
| `/error`, unknown URLs | everyone | `features/errors` | none |

The three portals share one layout (`AppShellComponent`). The guest page does not: it must stay small and fast on a phone with a slow connection (plan 8.9, 14.1).

## Folder Structure

```text
src/
├── styles.scss, styles/            global styles, see UI_ARCHITECTURE.md
└── app/
    ├── app.config.ts               root providers (no Angular Material imports)
    ├── app.routes.ts               top-level lazy routes
    ├── core/
    │   ├── config/                 APP_CONFIG (API base URL)
    │   ├── http/                   problem details, navigation error handler
    │   ├── i18n/                   Transloco setup, catalogs, Accept-Language, translated titles
    │   ├── layout/                 app shell, header, side navigation, navigation types
    │   ├── material/               provideMaterialDefaults()
    │   └── theme/                  light / dark / system preference
    ├── shared/
    │   ├── text/                   search normalization (case, diacritics, đ/dj)
    │   └── ui/                     loading, empty, error state, status badge, confirmation dialog, notifications
    └── features/
        ├── admin/ venue/ event/    portal navigation + routes
        ├── design-system/          living UI reference, one component per area in sections/
        ├── errors/                 error and not-found page
        └── under-construction/     temporary placeholder pages
```

A feature grows inside its folder:

```text
features/event/
├── event.navigation.ts
├── event.routes.ts
├── i18n/                          en.ts, sr-Latn.ts (feature scope)
├── data-access/                   guests.api.ts, guest.types.ts
├── pages/guests/                  guests.page.ts/.html/.scss (routed)
└── components/guest-table/        feature components used by pages
```

Create folders only when they have content. Pages own routing concerns and orchestrate data; components receive inputs and emit outputs.

## Routing

`app.routes.ts` lazy-loads one route group per portal. Each portal route file mounts the shell:

```ts
export const eventRoutes: Routes = [
  {
    path: '',
    providers: [provideMaterialDefaults()],
    loadComponent: () => import('../../core/layout/app-shell/app-shell.component').then(({ AppShellComponent }) => AppShellComponent),
    data: { navigation: eventNavigation },
    children: [
      // real pages first
      { path: 'guests', title: 'navigation.guests', loadComponent: () => import('./pages/guests/guests.page').then(({ GuestsPage }) => GuestsPage) },
      // placeholders for the remaining planned pages
      ...underConstructionRoutes(eventNavigation),
    ],
  },
];
```

- `withComponentInputBinding()` binds route params, query params and `data` to component inputs. The shell receives `navigation` that way; pages can declare `readonly eventId = input.required<string>()`.
- Route `title` values are translation keys. `TranslatedTitleStrategy` renders "Page · Event Platform" and re-translates on language change.
- A failed navigation (resolver error, failed lazy chunk) is redirected by `handleNavigationError` to `/error`, with the failure in navigation state, so the URL stays clean. Unknown URLs, including unknown pages inside a portal (portals have no wildcard of their own), hit the root wildcard route with `data: { status: 404 }`.
- A missing lazy chunk usually means a new deployment replaced the hashed files of an open tab. The handler then reloads the target URL once (guarded by a 10-second timestamp in `sessionStorage` against loops) instead of showing an error.
- The error page heading, description and document title are always translated from the status (`navigationErrorTitle` resolver, `getErrorMessageKeys`). Server `status`, `code` and `traceId` appear as technical details. "Try again" performs a full page load.

### Adding a portal page

1. Add or confirm the item in `<portal>.navigation.ts` (label key, icon, relative path).
2. Create the page in `features/<portal>/pages/<page>/`.
3. Declare its route before `...underConstructionRoutes(...)` with `title` set to the navigation label key.
4. Put the page text in the feature catalog (`features/<portal>/i18n/`).
5. The placeholder generated for the same path stays in the list but never matches, because the router takes the first match. Once every item of a portal has a real page, remove `underConstructionRoutes()` from that portal.

## Bundle Size and Angular Material

esbuild cannot split a module: if the root bundle imports anything from a Material entry point (even just an injection token), that entire entry point moves into the initial download as soon as any lazy page uses it. That is why:

- `app.config.ts` and `app.routes.ts` never import from `@angular/material`.
- Material defaults come from `provideMaterialDefaults()`, registered on each top-level lazy route group (portal shells, error page, design system): form-field appearance, translated paginator, date adapter and a route-level `MatDialog`, so dialogs opened from pages see those defaults.
- Icons are Material Symbols SVG files (`@material-symbols/svg-400`, outlined) copied to `/icons` by `angular.json`. The same function registers an icon resolver on the root `MatIconRegistry`, so `<mat-icon svgIcon="group">` loads `icons/group.svg` on demand (about 1 kB each, cached) and icons also render in snackbars and in dialogs opened by root services. There is no icon font: the variable Material Symbols font is about 4 MB.
- Root services such as `ConfirmationDialogService` cannot see route-level providers; pass their dialog configuration explicitly.

Keep the production build free of budget warnings (`initial` warns at 500 kB). Check the size report after adding dependencies.

## HTTP and Data Access

- The API is always same-origin under `/api`. In development `ng serve` proxies `/api` to `http://localhost:5249` (`proxy.conf.json`, no path rewrite). In production ASP.NET Core will serve the Angular build and the API together (plan 16.6). `APP_CONFIG.apiUrl` is `/api`; there are no environment files.
- Current API status: the .NET project is still the template. Its endpoints do not use the `/api` prefix yet and it does not serve the Angular build; both are required before the first real data-access service.
- `acceptLanguageInterceptor` adds the active UI language as `Accept-Language` to API requests only, so server messages and exports follow the UI language.
- Data access is a plain service per resource:

```ts
@Service()
export class GuestsApi {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(APP_CONFIG).apiUrl;

  list(eventId: string): Observable<readonly GuestListItem[]> {
    return this.http.get<readonly GuestListItem[]>(`${this.apiUrl}/events/${eventId}/guests`);
  }
}
```

- Errors are RFC 9457 problem details (`ApiProblemDetails`). The API includes a stable `code` (e.g. `TABLE_CAPACITY_EXCEEDED`) and a `traceId`. Show a translated message for known codes, otherwise the server `detail`; show the `traceId` in `app-error-state` so users can quote it to support.

## State

- Component state: signals, `computed()`, `linkedSignal()`.
- Server data: data-access observables converted where convenient (`toSignal`, or Angular resource APIs when they fit the case).
- Cross-page state: a feature-level `@Service()` only when two pages genuinely share it. No NgRx, no facades by default.

## Forms

Typed Reactive Forms with Angular Material controls are the default. Validation messages are translated and shown with `mat-error`; required fields are marked; the submit button uses the async progress pattern; the form keeps its values after a recoverable server error. Signal Forms are stable in Angular 22: evaluate them when the first real form is built and record the decision here.

## Internationalization

Transloco loads catalogs at runtime, so the language can change without a reload (plan 9).

| Catalog | Location | Registered by |
|---|---|---|
| app-wide (`app`, `common`, `header`, `portal`, `navigation`, `paginator`, `navigationError`, `underConstruction`) | `core/i18n/translations/` | `provideAppI18n()` in `app.config.ts` |
| feature | `features/<feature>/i18n/` | `provideFeatureTranslations('<scope>', loaders)` in the feature routes |

```ts
providers: [
  provideFeatureTranslations('guests', {
    en: () => import('./i18n/en').then(({ default: translation }) => translation),
    'sr-Latn': () => import('./i18n/sr-Latn').then(({ default: translation }) => translation),
  }),
],
```

Feature keys are used as `t('guests.title')`.

- Initial language: the user's stored choice, else the first matching browser language (Serbian, Croatian, Bosnian and Montenegrin map to `sr-Latn`, English to `en`), else `en`. Only an explicit choice through `LanguageService.select()` is stored; a detected language is not, so it keeps following the browser.
- `en.ts` is the source; every other catalog ends with `satisfies typeof en`, so missing keys fail the build. Missing keys at runtime fall back to English.
- `AppComponent` keeps `<html lang>` in sync with the active language.
- Dates and numbers are formatted per language with `Intl` / Angular pipes. Register Angular locale data for `sr-Latn` when the first page formats dates with Angular pipes. Material datepicker and timepicker already follow the active language through the date adapter in `provideMaterialDefaults()`.

Adding a language: add it to `supportedLanguages` and the loaders in `i18n.config.ts`, add a catalog per scope (the compiler lists every missing key), and decide which browser languages map to it.

## Theme

`ThemeService` stores `light`, `dark` or `system` and writes `<html data-theme>`. Preferences use `core/storage/preference-storage.ts`, which tolerates blocked `localStorage` instead of breaking startup. Tokens use `light-dark()`, so `system` follows the operating system. The guest page will use the event's own theme instead.

## Commands

```bash
npm start                    # dev server with /api proxy
npm run build                # production build, size report and budgets
npm test -- --watch=false    # Vitest unit tests
```
