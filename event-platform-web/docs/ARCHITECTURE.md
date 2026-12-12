# Architecture

How the Event Platform web app is structured and why. The binding rules are in `../AGENTS.md`; this document explains them and shows the recipes. Product context: `../../EVENT_PLATFORM_PRODUCT_AND_BUSINESS_PLAN.md` (Serbian), especially chapters 5, 8, 9 and 16.

## Applications and URLs

One Angular application and one deployment serve every user group (plan 16.6, 16.7). Each area is a lazy route group with its own layout. Paths are English and never contain the language; the language is chosen on the page.

| Area | URL | Users | Sign-in | Feature folder | Layout |
|---|---|---|---|---|---|
| Public product site | `/`, `/privacy`, `/terms` (`/pricing` later) | everyone | no | `features/public` | `PublicLayoutComponent` |
| Account | `/login`, `/login/verify`, `/login/name`, `/invite/:token` (`/register` and `/forgot-password` redirect to `/login`) | everyone | no | `features/auth` | `AuthLayoutComponent` (centered card) |
| Guest page | `/e/:publicToken` | guests | no | `features/guest` | own page, no Material |
| Personal invitation (phase 2) | `/i/:invitationToken` | one household | no | `features/guest` | own page, no Material |
| Profile | `/account` | anyone signed in | yes | `features/account` | `AppShellComponent` |
| Event portal | `/events/:eventId/...` | owner, editor, viewer | yes | `features/event` | `AppShellComponent` |
| Venue portal | `/venues/:venueId/...` | owner, coordinator | yes | `features/venue` | `AppShellComponent` |
| Reception and kitchen | `/s/:staffToken` | venue staff on the event day | no; link + PIN | `features/staff` | own page with `AppHeaderComponent` (no account) |
| Platform admin | `/admin/...` | platform team | yes (local admin role) | `features/admin` | `AppShellComponent` |
| Design system | `/design-system` | developers | (admin later) | `features/design-system` | own page |
| Errors | `/error`, unknown URLs | everyone | no | `features/errors` | own page |

- **Guests get a public token, never the internal event ID.** It is random, short enough for a QR code, and can be replaced if a link leaks without changing the event. Internal IDs appear only in the portals, behind sign-in.
- **Portal URLs mirror the API:** `/events/:eventId` ↔ `/api/events/{eventId}`, `/venues/:venueId` ↔ `/api/venues/{venueId}`, `/admin` ↔ `/api/admin`, `/e/:publicToken` ↔ `/api/public/events/{publicToken}`, `/s/:staffToken` ↔ `/api/staff/...` (a short-lived staff session after the PIN).
- **Every signed-in page uses one `AppShellComponent`** (header and side navigation), mounted once by `signed-in.routes.ts` above the admin, venue and event portals and `/account`, so moving between them keeps the shell and its navigation in place. Only the public site, sign-in, guest and staff pages have their own layouts.
- **Sign-in and `/` open the account's start page** (plan 16.7.2): the last workspace used if it is still available, otherwise the first one (admin, venues, then events by date). An account without memberships lands on its profile, which explains that access comes through an invitation.
- **One side navigation for the whole account** (plan 16.7.2). It has a section per kind of access, always in this order: Venue (venue owner or coordinator), Event (event member), Administration (platform admin); a section exists only when the account has that access or is on such a page. Each feature defines its items (`venue.navigation.ts`, `event.navigation.ts`, `admin.navigation.ts`, relative to the workspace root); `signed-in.routes.ts` passes them to the shell. A section heading shows the kind and the selected venue or event; items name kinds of things, not resources. With several sections, a heading collapses its section (kept per device) and the section opens again when the account moves into it. Profile (`/account`) closes the list.
- **The header switcher selects what the sections point to.** `app-context-switcher` names the current place (a venue, an event or Administration; "Workspaces" elsewhere) and its menu lists every place the account works: its venues, its events (upcoming first) and Administration; more than eight places get a search field. Selecting a venue opens it and points the venue section to it, and the same for an event; elsewhere a section points to the venue or event used last. It appears for every account that works somewhere; there is no back link and no venue or event list (`/venues` and `/events` redirect to the start page, which is also where deleting an event leads). One person can hold several roles (plan 5.1) and sees them all at once this way.
- **One invitation URL** (`/invite/:token`) covers a venue inviting an organizer, an organizer inviting a collaborator and a venue inviting staff.
- **Reception and kitchen use a link with a PIN, not an account** (plan 16.7, 18.2). The venue coordinator creates one link per role for one event; it expires the day after the event and can be revoked. Reception sees names and tables only; the kitchen sees meal counts per table and in total, without names. Venue owners and coordinators sign in.
- **Activation (the organizer's payment) unlocks the event-day features** (plan 8.11): the venue's guest list, seating and exports, reception and kitchen links, the organizer's exports and the guest page. Before activation the venue sees only the basics and counts (no names, seating or meal totals).
- The header's theme and language buttons and account menu (who is signed in, Profile, Sign out; on a phone also Theme and Language) are available on every signed-in page; the product name links to `/`, the start page.

### Route groups in app.routes.ts

Areas that own several unrelated paths use matchers from `core/routing/url-matchers.ts`, so a group's code loads only for its own URLs (the guest page never loads portal or Material code):

- `firstSegmentIn('', 'privacy', 'terms')`, `firstSegmentIn('login', 'register', 'forgot-password', 'invite')` (the last two only redirect to `/login`), `firstSegmentIn('e', 'i')`, `firstSegmentIn('s')`: match on the first segment; children declare the full paths.
- `firstSegmentIn('admin', 'venues', 'events', 'account')`: the signed-in area (`signed-in.routes.ts`), one shell with the portals and `/account` as children.

### Sign-in and demo boundary

Sign-in has no passwords (plan 16.8). `/login` (`SignInPage`) asks for the email address, with a Cloudflare Turnstile widget when the API reports a site key (`GET /api/auth/options`), and then for the six-digit code from the email (pasted codes are cleaned, six digits submit at once, a new code after the countdown, another address). The Turnstile widget is rendered with the action the API reports (`turnstileAction`), and the API accepts only a token for that action on its own host. The link in the same email opens `/login/verify`, which signs in only after the person presses "Sign in": mail scanners open links and some run scripts, so an automatic post would use up the one-time link. When another account is signed in on the device, the page says that the link replaces it. A successful check sets the session cookie and ends the session the browser had before; `afterSignIn()` reloads the session and continues to `/login/name` when the account has no name yet, otherwise to the `returnUrl` the sign-in was asked from (only paths of this app), otherwise to the start page, replacing the sign-in pages in the history. `requireSession` sends every account without a name to `/login/name`, so teams always show names. Problem codes of the sign-in have their own texts (`sign-in-problem.ts`).

`core/auth/AuthService` loads `/api/auth/me` once (cached until `reloadSession()`), shows the account in the header, saves the name and signs out (`signOut()`: a form POST with the antiforgery token read at that moment). Without a session the guards and the session-expired interceptor (a 401 on a request marked `REQUIRES_SESSION`) open `/login?returnUrl=...`. The profile (`/account`) shows where the account works (with leaving a venue or event team, refused for the last owner), edits the name, holds the theme and language of the device and offers signing out here and "Sign out everywhere else" for a device left signed in. The API enforces resource access and checks the session in its database on every request. The admin guard calls `/api/admin/access`, which requires an active account with the local `Admin` role.

Signed-in accounts never see the landing page or a sign-in page: `redirectSignedIn` and `redirectSignedInFromLogin` send them to their start page (or to the `returnUrl` of the sign-in page). `core/workspaces/WorkspaceService` loads the memberships (`/api/events`, `/api/venues` and `canAccessAdmin` from `/api/auth/me`) and picks the start page: the last workspace used (stored per account in `localStorage` when the shell's place changes, together with the last venue and event) if it is still available, otherwise the first workspace, otherwise `/account`. `WorkspaceService.loaded` holds the memberships last loaded; the shell builds the navigation sections and the header switcher from them and the current place (`core/workspaces/workspace-navigation.ts`), so every reload (opening the switcher, a rename, an accepted invitation, the start page) updates both. Until the memberships load, or if loading fails, the current portal still shows its section.

The event and venue routes resolve the resource (`workspace`: the event, or the venue with the account's role in it) from the scoped read endpoints, which also checks access before a page opens. The shell shows its name in the section heading and the switcher, and every page of the portal gets it as the `workspace` input (`input.required<VenueSummary>({ alias: 'workspace' })`; the event portal's `EventSummary`, only the name for the example event), so a page knows the role without loading it again. A missing or inaccessible resource uses the standard not-found error. Event creation starts at the venue (plan 7.1), with the hall of the event (plan 8.5). The flows, with the remaining demo under synthetic data and the existing demo IDs:

```text
/  →  "Sign in" → /login → email → code from the email (or its link → /login/verify) → start page (admin | venue | event | /account)
first sign-in → /login/name ("What should we call you?") → start page
/invite/:token → "Sign in to accept" → /login?returnUrl=/invite/:token → back to the invitation
header switcher → venue | event | Administration
/ (signed in) → start page
/  →  "See an example" → /e/k7Qm2xP9 (guest page skeleton)
/invite/demo → "Accept invitation" → /events/demo
Side navigation: Venue, Event, Administration sections (by access), Profile at the bottom; header: theme, language, account menu → Profile | (phone: Theme ▸ | Language ▸) | Sign out

Guest list and meals (plan 8.4, 8.6):
/events/:eventId/guests → counts, search (also by table), filters (status, category, meal, table; also from ?status=, ?category=, ?meal=, ?seating=) → "Add guest" ("Add and enter another") | row: name → dialog, ⋮ → edit, copy, table, status, delete | selection → status, meal, table, delete (owner, editor; viewer reads)
/events/:eventId/meals → meals per menu (of them not sure yet), not chosen, crew apart, "other" meals with notes → "Show guests" → /guests?meal=…

Event layout (plan 8.5):
/venues/:venueId/events → "New event" → halls (the only one is taken; of several, any number, none = later)
/venues/:venueId/events/:eventId → "Halls" → …/layouts/:layoutId: one hall's copy in the scheme editor, newer hall scheme, removal
                                   (admin: /admin/events/:eventId → /admin/events/:eventId/layouts/:layoutId)
/events/:eventId/seating → per hall: map and table list with seats taken (totals over all halls, guests without a table → /guests?seating=unseated)
                           → pick a table → its guests ("Move" → table dialog), "Add guests", name for the event, "Mark as not used" (owner, editor)
Seated guests lock the venue's side (plan 8.5): a hall with guests is not taken again, reset or removed; a table with guests is not
removed, marked unused or given fewer seats than its guests take (the editor refuses it, the API answers 409 as well).

Activation and the event day:
/venues/demo/events/demo → locked: basics and counts, "Remind the organizer"
/events/demo/publish → "Activate event" (no real payment)
/venues/demo/events/demo → seating by table, exports, "Create link" for reception and kitchen
/s/doc-7Fq2 (reception) | /s/kuh-3Xm9 (kitchen) → PIN 4826 → guest search | meals per table
```

`core/config/prototype-links.ts` holds the example guest page link. `core/prototype/` holds the synthetic demo events, guests and staff links and `PrototypeEventService`, which keeps demo activation in `localStorage` across tabs. Remove each demo flow when its corresponding API feature is ready.

## Folder Structure

```text
src/
├── styles.scss, styles/            global styles, see UI_ARCHITECTURE.md
└── app/
    ├── app.config.ts               root providers (no Angular Material imports)
    ├── app.routes.ts               top-level lazy routes
    ├── core/
    │   ├── auth/                   session lookup, hosted sign-in URLs, route guards
    │   ├── venues/                 venue profile (VEN-01) and halls (VEN-04, plan 8.5) shared by the venue, admin and event portals:
    │   │                           profile form and view; hall types and rules, HallsClient, hall list and page, scheme editor
    │   │                           (gridstack, lazy stylesheet) and read-only map (CSS grid, tables can be picked); scopes `halls`, `venueProfile`
    │   ├── events/                 the venue's view of an event (VenueEvent) and the event draft dialog of the venue and admin
    │   │                           portals; scope `eventDraft`. `layout/`: the event's copies of its halls' schemes (plan 8.5),
    │   │                           with EventLayoutClient, add-hall dialog, halls section and layout screen; scope `eventLayout`
    │   ├── teams/                  TeamClient and app-team-manager (venue team, event collaborators, admin)
    │   ├── workspaces/             memberships, start page, last used workspace, navigation sections and switcher
    │   ├── config/                 APP_CONFIG (API base URL)
    │   ├── http/                   problem details, problemMessage(), navigation error handler
    │   ├── i18n/                   Transloco setup, catalogs, Accept-Language, translated titles
    │   ├── layout/                 app shell (the signed-in area), header, side navigation, switcher, account, language and theme menus
    │   ├── routing/                URL matchers for route groups, unsaved-changes guard
    │   ├── material/               provideMaterialDefaults()
    │   ├── prototype/              synthetic demo data and activation state (until the API exists)
    │   └── theme/                  light / dark / system preference
    ├── shared/
    │   ├── text/                   search normalization (case, diacritics, đ/dj)
    │   ├── forms/                  validators (required text, email address)
    │   └── ui/                     loading, empty, error state, status badge, confirmation dialog, notifications, team table,
    │                               invite dialog, table filter, setting action
    └── features/
        ├── public/                 product site: landing, privacy, terms
        ├── auth/                   sign-in (email and code, link from the email, name), invitation
        ├── guest/                  guest page and personal invitation (no Material)
        ├── account/                profile (/account): where you work (leave a team), name, preferences, sign out
        ├── staff/                  reception and kitchen pages behind a staff link and PIN
        ├── admin/ venue/ event/    portal routes + their navigation section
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

`app.routes.ts` lazy-loads one route group per area. The signed-in area (`signed-in.routes.ts`) mounts the shell once, with `provideMaterialDefaults()`, the session guard and every feature's navigation section, and lazy-loads each portal below it:

```ts
// signed-in.routes.ts
const navigation: AppNavigation = { venue: venueNavigation, event: eventNavigation, admin: adminNavigation };

export const signedInRoutes: Routes = [
  {
    path: '',
    canActivateChild: [requireSession],
    providers: [provideMaterialDefaults()],
    loadComponent: () => import('./core/layout/app-shell/app-shell.component').then(({ AppShellComponent }) => AppShellComponent),
    data: { navigation },
    children: [
      { path: 'events/:eventId', loadChildren: () => import('./features/event/event.routes').then(({ eventRoutes }) => eventRoutes) },
      // admin, venues/:venueId, account
    ],
  },
];

// features/event/event.routes.ts
export const eventRoutes: Routes = [
  {
    path: '',
    resolve: { workspace: /* the event, from the API */ },
    providers: [provideFeatureTranslations('eventPortal', …)],
    children: [
      // real pages first
      { path: 'settings', title: 'navigation.eventSettings', loadComponent: () => import('./pages/settings/event-settings.page').then(({ EventSettingsPage }) => EventSettingsPage) },
      // placeholders for the planned pages, matched only in the prototype events
      ...underConstructionRoutes(eventNavigation, ({ eventId }) => isPrototypeEvent(eventId)),
      // the planned overview: a real event opens on its first real page
      { path: '', pathMatch: 'full', redirectTo: 'settings' },
    ],
  },
];
```

- `withComponentInputBinding()` binds route params, query params and `data` to component inputs. The shell receives `navigation` that way; pages can declare `readonly eventId = input.required<string>()`.
- Navigation items not built yet are `planned: true`: only the prototype venue and events list them and open their placeholders, so a real workspace shows only real pages. A portal root whose start page is planned redirects to its first real page (venue: events, event: team and settings, administration: venues). `roles` limits an item to roles in the workspace (the venue team is for owners).
- Route `title` values are translation keys. `TranslatedTitleStrategy` renders "Page · Event Platform" and re-translates on language change.
- A failed navigation (resolver error, failed lazy chunk) is redirected by `handleNavigationError` to `/error`, with the failure in navigation state, so the URL stays clean. Unknown URLs, including unknown pages inside a portal (portals have no wildcard of their own), hit the root wildcard route with `data: { status: 404 }`.
- A missing lazy chunk usually means a new deployment replaced the hashed files of an open tab. The handler then reloads the target URL once (guarded by a 10-second timestamp in `sessionStorage` against loops) instead of showing an error.
- The error page heading, description and document title are always translated from the status (`navigationErrorTitle` resolver, `getErrorMessageKeys`). Server `status`, `code` and `traceId` appear as technical details. "Try again" performs a full page load.

### Adding a portal page

1. Add or confirm the item in `<portal>.navigation.ts` (label key, icon, relative path) and drop its `planned` flag.
2. Create the page in `features/<portal>/pages/<page>/`.
3. Declare its route before `...underConstructionRoutes(...)` with `title` set to the navigation label key.
4. Put the page text in the feature catalog (`features/<portal>/i18n/`).
5. Without `planned` the item gets no placeholder. Once no item of a portal is planned, remove `underConstructionRoutes()` from that portal; if the start page was planned, replace the root redirect with its route.

## Bundle Size and Angular Material

esbuild cannot split a module: if the root bundle imports anything from a Material entry point (even just an injection token), that entire entry point moves into the initial download as soon as any lazy page uses it. That is why:

- `app.config.ts` and `app.routes.ts` never import from `@angular/material`.
- Material defaults come from `provideMaterialDefaults()`, registered on each top-level lazy route group (portal shells, error page, design system): form-field appearance, translated paginator, date adapter and a route-level `MatDialog`, so dialogs opened from pages see those defaults.
- Icons are Material Symbols SVG files (`@material-symbols/svg-400`, outlined) copied to `/icons` by `angular.json`. The same function registers an icon resolver on the root `MatIconRegistry`, so `<mat-icon svgIcon="group">` loads `icons/group.svg` on demand (about 1 kB each, cached) and icons also render in snackbars and in dialogs opened by root services. There is no icon font: the variable Material Symbols font is about 4 MB.
- Root services such as `ConfirmationDialogService` cannot see route-level providers; pass their dialog configuration explicitly.

Keep the production build free of budget warnings (`initial` warns at 500 kB). Check the size report after adding dependencies.

## HTTP and Data Access

- The API is always same-origin under `/api`. In development `ng serve` proxies `/api` to `http://localhost:5249` (`proxy.conf.json`, no path rewrite). In production ASP.NET Core will serve the Angular build and the API together (plan 16.6). `APP_CONFIG.apiUrl` is `/api`; there are no environment files.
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

- Errors are RFC 9457 problem details (`ApiProblemDetails`). The API includes a stable `code` (e.g. `TABLE_CAPACITY_EXCEEDED`), a `traceId` and a `detail` already translated by `Accept-Language`; a 429 also carries `retryAfterSeconds`. A failed action shows `problemMessage(error, transloco)` (the `detail`, else a generic "not saved" text) and a failed load `detail || t('common.loadFailed')`; show the `traceId` in `app-error-state` so users can quote it to support. Only flows that react to a specific code branch on it (sign-in in `sign-in-problem.ts`, a 404 that shows "not found").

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
| shared by several portals (`halls`, `venueProfile`, `eventDraft`, `eventLayout`) | `core/venues/i18n/`, `core/events/i18n/`, `core/events/layout/i18n/` | `...provideVenueTranslations()`, `provideEventDraftTranslations()`, `provideEventLayoutTranslations()` in the routes of every portal that uses them, so the guest page never loads them |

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
