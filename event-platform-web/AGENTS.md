# AGENTS.md

Rules for all work inside the Event Platform Angular app. They add to the root `AGENTS.md`.

The app hosts the platform admin, venue and event (organizer) portals, and later the public guest page. Users are mostly non-technical organizers and venue staff, often on a tablet or phone, and guests on a phone with a slow connection.

Before changing code, inspect the nearby feature, `/design-system`, `shared/ui`, the global `.ep-*` patterns and the tokens. Reuse established patterns; do not invent alternatives without a concrete reason.

Background and rationale: `docs/ARCHITECTURE.md` (structure, routing, data, i18n) and `docs/UI_ARCHITECTURE.md` (visual system, components, accessibility).

## Stack

```text
Angular 22 (standalone, zoneless, OnPush by default)
Angular Material 22 + SCSS design tokens
Tailwind CSS 4 (layout utilities)
Transloco (runtime i18n)
TypeScript (strict), Vitest
```

## Angular Conventions

- Standalone components only. Do not set `standalone: true` or `changeDetection: OnPush`; both are defaults.
- `input()`, `output()` and `model()` instead of decorators; `computed()` for derived state; `linkedSignal()` for state reset by another source.
- Host bindings and listeners in the `host` object, never `@HostBinding` / `@HostListener`.
- `inject()` instead of constructor injection.
- New singleton services use `@Service()`, not `@Injectable({ providedIn: 'root' })`.
- Native control flow (`@if`, `@for`, `@switch`); `class` / `style` bindings instead of `ngClass` / `ngStyle`; import only the directives and pipes a template uses, never `CommonModule`.
- `NgOptimizedImage` for static images.
- Every component has separate `.ts`, `.html` and `.scss` files (omit `.scss` when there are no styles). No inline templates or styles, even for small components.
- File names use the 2016 style with type suffixes; classes keep the suffix:

```text
guest-list.component.ts   -> GuestListComponent
guests.page.ts            -> GuestsPage          (routed page)
guests.api.ts             -> GuestsApi           (HTTP data access)
guest.types.ts                                   (API contract types)
guests.routes.ts          -> guestsRoutes
```

## Architecture

```text
core      = application-wide infrastructure (config, http, i18n, layout, material, theme)
shared    = business-agnostic reusable UI and utilities
features  = business functionality, one folder per feature or portal
```

```text
features -> core, shared        allowed
core     -> shared              allowed (business-agnostic helpers, e.g. dates, search)
core     -> features            forbidden
shared   -> core, features      forbidden (shared may use Transloco and common.* keys)
feature  -> other feature       avoid; move truly shared code to shared/ or core/
```

- Every feature route is lazy (`loadChildren` / `loadComponent`).
- The signed-in area (`/admin`, `/venues/:venueId`, `/events/:eventId`, `/account`) shares one `AppShellComponent`, mounted by `signed-in.routes.ts`. Each portal defines its navigation section in `<portal>.navigation.ts` (paths relative to the portal root); the shell shows the sections the account has access to.
- **Never import from `@angular/material` in `app.config.ts`, `app.routes.ts` or anything they import eagerly.** It pulls Material into the initial bundle that the guest page must not pay for. Register `provideMaterialDefaults()` in the `providers` of each top-level lazy route group instead.
- Route `title` is a translation key (`TranslatedTitleStrategy` turns it into "Page · Event Platform").
- Navigation items of pages not built yet are `planned: true`: only the prototype venue and events show them, through `underConstructionRoutes(navigation, isPrototype)`. A real workspace never shows a placeholder; a portal root whose start page is planned redirects to the first real page. Declare a real page route before the placeholders (first match wins) and drop `planned`; remove `underConstructionRoutes()` once no page of the portal is planned.
- The public guest page gets its own lightweight route group outside the shell, with minimal JavaScript and Material.
- Do not create stores, facades, generic CRUD layers, repositories or wrapper services without a concrete need.

## Data, State and Forms

- No `HttpClient` in components or pages. Use feature data-access services: `features/<feature>/data-access/<resource>.api.ts`, built on `inject(APP_CONFIG).apiUrl`.
- Keep API contract types next to their data-access service (`*.types.ts`); do not duplicate them per component.
- API errors are problem details with a `detail` the API already translated by `Accept-Language`. A failed action shows `problemMessage()`, a failed load `detail || t('common.loadFailed')`; branch on `code` only where the flow reacts to it.
- Signals for synchronous state; RxJS where streams or events are the better abstraction (HTTP, debounced search). Clean up subscriptions with `takeUntilDestroyed`.
- Forms: typed Reactive Forms with Angular Material controls. Evaluate Signal Forms deliberately when the first real form is built; do not mix both approaches within one feature.
- Preserve form state after recoverable errors.

## Internationalization

- No hardcoded user-facing text anywhere: templates, `aria-label`, tooltips, titles, dialogs, snackbars, validation messages.
- Languages: `sr-Latn` and `en`. `en` is the source catalog and the fallback.
- App-wide text (shell, navigation, shared UI, `common.*`) lives in `core/i18n/translations/`. Feature text lives in `features/<feature>/i18n/` and is registered with `provideFeatureTranslations('<scope>', …)` in the feature routes. Text of core pieces used by several portals (halls, venue profile, event draft) has its own scope, registered by every portal that uses it.
- Every non-source catalog ends with `satisfies typeof en`, so a missing key fails the build.
- Reuse `common.*` keys instead of duplicating generic words.
- Translation catalogs are for UI text only. Event content (names, schedule, information) is user data, stored per language by the API.

## UI and UX

- Visual direction: calm, clear and approachable, not dense enterprise UI. 15px body text.
- Every interactive row is 40px (`--ep-control-height`): buttons, fields, dropdown options, menu items, tabs, navigation. Tables use 48px rows. Change heights only through tokens and the global styles, never per component.
- Use `--ep-*` tokens for color, spacing, radius, typography and sizes. No hardcoded visual values.
- Styling responsibilities:

```text
layout, spacing, responsive composition -> Tailwind
tokens and themes                       -> styles/_tokens.scss
Material theme and overrides            -> styles/_material.scss
CDK overlay content                     -> styles/_overlays.scss
reusable application patterns (.ep-*)   -> styles/_patterns.scss
local, complex presentation             -> component .scss
interactive controls                    -> Angular Material
```

- Customize Material only through theming APIs and `mat.*-overrides` mixins. Never style `.mat-mdc-*` / `.mdc-*` internals or rely on Material DOM structure.
- Do not wrap Material controls (`AppButton`, `AppInput`) unless the wrapper adds real shared behavior.
- Entity screens: a list is a table (search, status filter, primary action top right) and a row opens the detail; a detail shows the header, the details form, table sections, then dangerous actions at the bottom.
- Settings and details sections use the profile layout: `.ep-setting-field` rows with the label and its explanation on the left and the field, value or action on the right (`.ep-setting-field-control` for a field saved with its own button, `.ep-setting-field-value` for a value that is only shown, `app-setting-action` for one action); several fields saved together share one save button in `.ep-surface-footer`.
- Use the shared building blocks: `app-loading-state`, `app-empty-state`, `app-error-state`, `app-status-badge`, `app-team-manager` with a `TeamClient` (every place a team is managed; `app-team-table` and `TeamInviteDialogComponent` underneath), `app-table-filter`, `app-setting-action` (settings rows with one action, including the dangerous actions), `app-avatar`, `ConfirmationDialogService`, `NotificationService`, `matchesSearch()`, and the global patterns (`.ep-page`, `.ep-field`, `.ep-surface-*`, `.ep-table-*` with `.ep-table-stack` on every list table, `.ep-search-field`, `.ep-setting-field`, `.ep-link-list` with `.ep-link-list-row` for row actions, `.ep-disclosure` for a block shown on demand, `.ep-table-select` with an `.ep-selection-bar` for actions on several rows, `.ep-stat-list` for key counts, `.ep-text-link` for a name that opens its row, `.ep-back-link`). The catalog is in `docs/UI_ARCHITECTURE.md`.
- Text links are styled globally (primary color, underlined); an anchor that looks like something else (button, list row, navigation) sets its own color and `text-decoration`.
- Form fields have a visible label above them (`.ep-field`), never a floating `mat-label`. Toolbar search fields may use placeholder plus `aria-label`.
- Async actions use the native Material progress button (`[showProgress]` with a projected `mat-spinner progressIndicator`), are disabled while running with `disabledInteractive` (keeps keyboard focus), and the handler returns early while the action runs.
- Icons: `<mat-icon svgIcon="name">` with a Material Symbols outlined name (bind `[svgIcon]` for dynamic names). Never use ligature text inside `<mat-icon>`; there is no icon font.
- A clear (×) button inside a field moves focus back to the input, because the button disappears with the value.
- One filled primary action per area; destructive actions use `.ep-button-danger` and a confirmation that names the action.
- Build feature UI from these ready-made pieces. When something is missing, add it once globally (token, pattern or `shared/ui` component), show it in the matching `/design-system` section, then use it; do not solve it locally in a feature.

## Required UX States

Handle where relevant: loading, empty, error, disabled, submitting, hover / focus / selected, narrow screens (390px), keyboard use, light and dark theme. Do not implement only the happy path.

## Accessibility

WCAG 2.2 AA is the minimum:

- every control has an accessible name; icon-only buttons get a translated `aria-label`; decorative icons get `aria-hidden="true"`
- visible focus, logical tab order, dialogs that trap and restore focus
- status is never communicated by color alone
- drag and drop and graphic seating maps always have a keyboard or menu alternative
- meaningful page titles and a correct `<html lang>`

## Engineering Rules

Prefer the smallest clean, production-quality solution. Avoid hacks, copy-pasted CSS, magic values, speculative abstractions, excessive Material overrides and unrelated refactors. Comments explain why, not what.

## Definition of Done

1. Follows this file, the docs and the existing patterns.
2. `npm run build` passes without errors or budget warnings.
3. Existing tests pass (`npm test -- --watch=false`).
4. Both catalogs are complete and no user-facing text is hardcoded.
5. UI changes are checked at 390px and desktop width, in light and dark theme, with the keyboard.
6. No unrelated changes.

## Commands

Run from this folder (or prefix with `npm --prefix event-platform-web` from the repository root):

```bash
npm start                    # dev server on http://localhost:4200, proxies /api to http://localhost:5249
npm run build                # production build into dist/
npm test -- --watch=false    # unit tests (Vitest)
```
