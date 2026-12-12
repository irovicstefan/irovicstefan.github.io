# UI Architecture

The visual system of the Event Platform web app and how to use it. The binding rules are in `../AGENTS.md`. The living reference is the `/design-system` page: every shared component is shown there, and each global pattern is added when a page first uses it.

## Direction

The users are organizers without technical background, venue coordinators and staff, and guests. The UI should feel calm, clear and trustworthy, closer to a well-made consumer app than to a dense enterprise console:

- one obvious primary action per area, clear hierarchy, plain language
- comfortable sizes for tablets and phones, not only desktop
- restrained color; status shown with text plus color
- errors that say what went wrong and how to fix it (plan 14.1)

Angular Material provides behavior and accessibility. The visual identity comes from our tokens, not from default Material styling.

## Tokens

All visual values live in `src/styles/_tokens.scss` as `--ep-*` custom properties. Colors use `light-dark()`, so one token serves both themes.

| Group | Tokens | Notes |
|---|---|---|
| Brand | `--ep-color-primary`, `-hover`, `-pressed`, `-on-primary` | palette "Plum", gold in the dark theme (see Palettes); change it here only |
| Surfaces | `--ep-color-canvas`, `-surface`, `-surface-subtle` | page, cards, secondary areas |
| Text and icons | `--ep-color-text`, `-text-muted`, `-text-disabled`, `-icon` | |
| Borders | `--ep-color-border`, `-border-strong`, `-border-accessible` | `border` and `border-strong` are decorative (dividers, cards, outlined buttons); `border-accessible` (at least 3:1) marks control boundaries: field outlines, unchecked checkbox and radio, toggle track |
| Status | `--ep-color-{success,warning,danger,info}` with `-surface` and `-border`, `--ep-color-on-danger` | always paired with text |
| Interaction | `--ep-color-action-hover`, `-action-pressed`, `--ep-color-navigation-selected`, `--ep-color-selected`, `--ep-color-focus` | `navigation-selected`: current page and selected table rows; `selected`: the chosen option of a button group. In the dark theme both are a lighter plum, not a gold tint |
| Hall scheme | `--ep-color-table-surface` | the fill of a table on a hall scheme (map and editor), its own color rather than a status color |
| Spacing | `--ep-space-2xs` … `--ep-space-2xl` (2, 4, 8, 12, 16, 24, 32, 48 px) | Tailwind spacing is fine for layout |
| Radius | `--ep-radius-sm` 6px, `-md` 12px, `-lg` 16px, `-xl` 24px, `-full` | controls use `sm`, cards `md` |
| Sizes | `--ep-control-height` 40px, `-sm` 32px, `--ep-form-field-height`, `--ep-navigation-item-height`, `--ep-touch-target` 44px, `--ep-table-row-height` 48px | see "Heights" below |
| Icons | `--ep-icon-size-sm` 18px, `-md` 20px, `-lg` 24px | |
| Avatars | `--ep-avatar-size-sm` 32px, `-md` 40px, `-lg` 56px | header button, account menu, profile |
| Elevation and motion | `--ep-shadow-overlay`, `--ep-motion-duration-fast` 120ms | shadows only for overlays |
| Layout | `--ep-header-height` 56px, `--ep-sidebar-width` 240px, `-collapsed-width` 64px, `--ep-content-max-width` 1280px | |

### Heights

One height for every interactive row keeps the UI calm and aligned:

| Element | Height | Set in |
|---|---|---|
| Buttons, icon buttons, button toggles, form fields (input, select, autocomplete, date, time), tabs, side navigation items | 40px | `_material.scss`, side navigation |
| Options in select / autocomplete / timepicker lists, menu items | 40px | `_overlays.scss` |
| Small buttons (`.ep-button-sm`) | 32px | `_material.scss` |
| Table rows and toolbar | 48px | `_material.scss`, `_patterns.scss` |
| Header | 56px | app header |
| Primary actions on the guest page | 44px (`--ep-touch-target`) | guest page (planned) |

Material hardcodes 48px for options and menu items without a token, so `_overlays.scss` sets them with element + attribute selectors on our markup (`mat-option[role='option']`, `button[mat-menu-item]`). The select field gets slightly less vertical padding because its trigger is as tall as its 24px arrow. Never adjust heights per component; change the token.

### Typography

Two font tokens (plan 14.4):

- `--ep-font-sans`, the system font stack: body text, controls, tables, numbers, badges and small utility labels (for example the side navigation section headings). Native and fast.
- `--ep-font-heading`, **Lora** (serif, variable weight 400–700, SIL Open Font License): `h1`–`h3` (set in `_base.scss`) and the product name in the headers. It adds the warm, festive tone; do not use it for body text, controls or table content.

Lora is self-hosted from `@fontsource-variable/lora` in `styles/_fonts.scss`, with no external font service. Only the Latin, Latin Extended (Serbian Latin), Cyrillic and Cyrillic Extended subsets are declared; `unicode-range` makes the browser download only the files a page uses (about 20–40 kB each, typically Latin and Latin Extended). `font-display: swap` shows the Georgia/serif fallback until the file arrives. A heading element styled as a small utility label sets `font-family: var(--ep-font-sans)`. Icons are individual SVG files, not an icon font (see Icons).

| Role | Size / line height | Weight |
|---|---|---|
| Caption | 12 / 16 | 400–600 |
| Small (metadata, hints, badges) | 13 / 18 | 400–500 |
| Body | 15 / 22 | 400 |
| Section heading | 18 / 26 | 600 |
| Page title | 24 / 32 | 600 |
| Display (guest page headings) | 32 / 40 | 600–700 |

Use weights 400, 500, 600 and 700 only. Build hierarchy with size steps and spacing, not many font sizes.

### Palettes

The application palette is **Plum** (plan 14.4): a deep plum primary on warm off-white neutrals. It was chosen by comparing four candidates (Indigo, Plum, Sage, Midnight and sand) live on the real screens.

Its dark theme is **Plum and gold** (12.12.2026), an evening edition: midnight plum surfaces (canvas `#140a11`, surface `#1d1019`) with a champagne gold primary (`#e7c482`). The primary changes hue between the themes on purpose: plum carries the brand in both, and gold makes the dark theme festive. It was chosen over a deeper plum with a rose accent and a champagne-on-black variant, compared on the real screens. Keep gold an accent (filled buttons, checked controls, focus, links, table outlines), never a large surface. Selected fills (current page, selected rows, the chosen option of a button group) are a lighter plum, because a gold tint over plum turns muddy brown. In the dark theme the warning color is orange (`#f7a067`) rather than amber, so a warning is not mistaken for the gold accent. A palette consists of the primary, surface, text, icon, border, focus and interaction tokens; status colors are shared by every palette. Every value pair meets WCAG 2.2 AA in both themes: primary and muted text 4.5:1 and control boundaries 3:1 against canvas, surface and subtle surface, and text on primary 4.5:1.

`mat.theme` in `_material.scss` uses `mat.$magenta-palette` only as the base for the few Material colors that are not mapped to `--ep-*` tokens.

Possible later (plan 14.4; not built): palettes chosen per venue (venue portal and staff pages) and, with lower priority, per user. The guest page keeps its own per-event theme (EVT-05) in every case. If built:

- Define each palette as a block in `_tokens.scss` that overrides the palette tokens, e.g. `:root[data-palette='sage'] { --ep-color-primary: light-dark(…, …); … }`. No colors in TypeScript.
- Apply it as `<html data-palette>` the same way `ThemeService` applies `data-theme`, and store the choice on the venue or the user account (local storage only as a cache).
- Set the attribute before Angular starts (a small inline script in `index.html`) so the default palette does not flash on load.
- Offer only curated palettes; no free color picker. Check each one in both themes on the key screens (venue event, reception, kitchen, profile, design system) with the contrast rules above.

## Icons

Material Symbols, outlined, weight 400, as individual SVG files (`@material-symbols/svg-400`, copied to `/icons` at build time). Use `<mat-icon svgIcon="group" aria-hidden="true">`, or `[svgIcon]` for a dynamic name. Only the icons a page shows are downloaded (about 1 kB each, cached). Browse names at fonts.google.com/icons. There is no icon font and no ligature text in templates.

## Styling Responsibilities

| Concern | Where |
|---|---|
| Layout, flex/grid, spacing, responsive composition | Tailwind utilities in templates |
| Design tokens and themes | `styles/_tokens.scss` |
| Document defaults, text links, focus ring, reduced motion | `styles/_base.scss` |
| Material theme and global overrides, `.ep-button-*` | `styles/_material.scss` |
| Content rendered in CDK overlays (menus, options) | `styles/_overlays.scss` |
| Reusable application patterns (`.ep-*`) | `styles/_patterns.scss` |
| Local, complex presentation | component `.scss` |

`styles.scss` is only the entry point. Use the narrowest scope that works: component, then feature, then `shared/ui`, then a global pattern. Do not rebuild Material controls with Tailwind.

## Angular Material

Customization order: theming API (`mat.theme`), `mat.theme-overrides`, component `mat.*-overrides` mixins, application tokens, component SCSS. Never target `.mat-mdc-*` / `.mdc-*` classes or Material's internal DOM.

Already configured globally: buttons, icon buttons, button toggles, form fields, select, autocomplete, options, checkbox, radio, slide toggle, menu, dialog, tabs, tooltip, snackbar, datepicker, timepicker, table, sort, paginator.

| Need | Use |
|---|---|
| Primary action | `matButton="filled"` (one per area) |
| Secondary action | `matButton="outlined"` |
| Tertiary / cancel | `matButton="text"` |
| Destructive action | `matButton="filled" class="ep-button-danger"`; a lower-emphasis one (e.g. revoke in a card) `matButton="text" class="ep-button-danger"` |
| Dense toolbar or table row | add `class="ep-button-sm"` |
| Icon-only action | `matIconButton` with a translated `aria-label` |
| Choice between a few options | `mat-button-toggle-group` |

Async action (`disabledInteractive` keeps the focused button focusable while it is disabled; the handler ignores repeated clicks because a disabled-interactive button still receives them):

```html
<button matButton="filled" type="button" disabledInteractive [showProgress]="saving()" [disabled]="saving()" (click)="save()">
  {{ t('guests.save') }}
  <mat-spinner progressIndicator diameter="16" [attr.aria-label]="t('guests.saving')" />
</button>
```

Form fields use the outline appearance and dynamic subscript sizing (from `provideMaterialDefaults()`). Do not use floating `mat-label`. Data-entry fields get a visible label above the field (`.ep-field`); a placeholder shows an example or prompt. Search and filter fields in toolbars may use a placeholder plus matching `aria-label` instead. Validation messages use `mat-error`; hints use `mat-hint`.

Field icons have one meaning each, so users learn them once:

- **Leading icon only for search.** A field where the user types to find something gets the search icon as prefix (`.ep-form-field-prefix` with `.ep-form-field-icon`): toolbar search, filters and pick-from-results fields. A typed value can be cleared with a trailing × button (`.ep-form-field-action`) that returns focus to the input.
- **No leading icon on data-entry fields** (name, city, email, phone, note): the label above already says what to enter, and an icon costs width on phones. Use the right input `type` (`email`, `tel`) for the keyboard instead.
- **Date, time and select fields** keep only Material's trailing toggle (calendar, clock, arrow).
- **Trailing content** is either a unit as text (`matTextSuffix`, e.g. "RSD", "min") or an icon button for an action on the value (clear, copy link, show password).

```html
<div class="ep-field">
  <label class="ep-field-label" for="guest-name">
    {{ t('guests.name') }}<span class="ep-field-required" aria-hidden="true">*</span>
  </label>
  <mat-form-field>
    <input id="guest-name" matInput formControlName="name" required [placeholder]="t('guests.namePlaceholder')" />
    @if (form.controls.name.hasError('required')) {
      <mat-error>{{ t('guests.nameRequired') }}</mat-error>
    }
  </mat-form-field>
</div>
```

For controls that are not native inputs (`mat-select`, `mat-radio-group`, `mat-slide-toggle`), give the label an `id` and set `aria-labelledby` on the control.

Datepicker and timepicker use the native date adapter from `provideMaterialDefaults()`; month names, date format and the first day of the week follow the active UI language. Typed date input relies on the browser's parser; switch to a dedicated adapter (e.g. date-fns) if a form needs reliable typed dates.

## Global Patterns

| Pattern | Purpose |
|---|---|
| `.ep-skip-link` | skip link of a shell, visible on keyboard focus |
| `.ep-page`, `.ep-page-header`, `.ep-page-actions` | page container with max width, title, description and actions |
| `.ep-section` | page section with an `<h2>` heading (`> h2`) and its content |
| `.ep-selection-bar` | the item picked on a scheme or map, or the rows picked in a table, described next to their actions (`role="toolbar"` with an `aria-label`): hall editor, the organizer's tables, the guest list. Inside `.ep-table-shell` it is a band under the toolbar. It disappears with the selection, so clearing it moves the focus back to the map or table |
| `.ep-stat-list`, `.ep-stat` | key counts above the list they sum up (`<dl>`, each `.ep-stat` a `dt` label with a `dd` number): the guest list |
| `.ep-text-link` (on a `button`) | a button that looks like a text link, for a name that opens its row in place (the guest dialog); anchors get the link style globally |
| `.ep-disclosure`, `.ep-disclosure-chevron` | a text button closing a surface that shows and hides a secondary block (`aria-expanded`, `aria-controls`, the block `[hidden]`); the chevron turns with `aria-expanded`. Used for the list that repeats a map as text, closed by default: hall editor, the organizer's tables |
| `.ep-link-list`, `.ep-link-list-item`, `-icon`, `-copy`, `-meta`, `-chevron` | bordered list of navigation rows (events, venues): icon, title with metadata, trailing badge and chevron |
| `.ep-link-list-row`, `.ep-link-list-actions` | a link-list row with its own actions (a ⋮ menu) next to the link, never inside it; the whole row highlights on hover (profile, "Where you work") |
| `.ep-surface-shell`, `.ep-surface-header`, `.ep-surface-body`, `.ep-surface-footer` | bordered card with a header row (title, hint `<p>`, action), padded body and, for a body that is one form of several rows, a footer with its save button at the end |
| `.ep-table-shell`, `.ep-table-toolbar`, `.ep-table-scroll`, `.ep-table`, `.ep-table-number`, `.ep-table-nowrap`, `.ep-table-actions`, `.ep-row-actions`, `.ep-table-state` | Material tables; an `app-empty-state` directly inside the shell loses its own border. A table without interactive cells that can scroll sideways gets `tabindex="0" role="region" aria-labelledby="<heading id>"` on `.ep-table-scroll`, so keyboard users can scroll it (the enclosing section then carries no label of its own) |
| `.ep-table-select`, `.ep-table-row-selected` | row selection for actions on several rows: a first column of `mat-checkbox`es (each labeled with the row's name; the header's "select all shown" is `.ep-table-wide`, so on a phone "select all" is in the selection bar), the selected rows highlighted, the actions in an `.ep-selection-bar`. The selection keeps only the shown rows: a row hidden by a search, a filter or another page drops out, so an action never reaches a row that is not on the screen. In a stacked table the checkbox stays left of the name |
| `.ep-table-stack` (on the `table`), `.ep-table-wide`, `[attr.data-label]` | below 640px a row stops scrolling sideways: the first cell (the name) on top, the other cells as muted lines under it, `.ep-table-actions` on the right; cells marked `.ep-table-wide` are left out there, and a cell with `data-label` (a count) shows its column name. The header stays for screen readers. Every list table uses it; tables that compare numbers across columns (the kitchen view) keep scrolling |
| `.ep-table-paginator` | `mat-paginator` as the table footer (last child of `.ep-table-shell`); labels are translated globally by `TranslatedPaginatorIntl` |
| `.ep-search-field` | 18rem search field in a toolbar; below 640px it shares the row with the status filter |
| `.ep-field`, `.ep-field-label`, `.ep-field-required`, `.ep-field-counter` | labeled form control; the counter (`mat-hint align="end"`) stays on one line |
| `.ep-text-muted` | secondary text (counts, metadata, "not assigned") |
| `.ep-text-danger`, `.ep-text-warning` | a problem stated next to the action it concerns (with `role="alert"`): danger when the action is blocked, warning when it stays allowed (a table with more guests than seats) |
| `.ep-dialog-description`, `.ep-dialog-fields` | dialog forms; a failed request is shown in the dialog with `app-error-state` |
| `.ep-setting-fields`, `.ep-setting-field`, `.ep-setting-field-copy`, `.ep-setting-field-control`, `.ep-setting-field-value` | the settings layout of the profile: one row per setting, the label and its explanation on the left, the field, value or action on the right (one column on a narrow screen). A field saved on its own sits with its save button in `.ep-setting-field-control` (the profile name, the event name); a value that is only shown is `.ep-setting-field-value`; a row whose control is one action is `app-setting-action`. Settings and the details of an entity use these rows: a field saved on its own has its button in the row, several fields saved together share one button in `.ep-surface-footer`. A component that renders rows (`app-venue-profile-fields`, `app-venue-profile-view`, `app-hall-fields layout="rows"`) is itself the `.ep-setting-fields` list, used as the surface body; the venue profile fields project the page's leading rows. `app-hall-fields` keeps the stacked fields for the create dialog (`layout="stacked"`, the default) |
| `.ep-form-field-prefix`, `.ep-form-field-icon`, `.ep-form-field-action` | icon prefix and trailing clear button in a form field |
| `.ep-snackbar--{success,info,warning,error}` | snackbar `panelClass` |
| `.ep-menu-item-danger` | destructive menu item |
| `.ep-back-link` | `<a matButton="text" class="ep-back-link">` with an `arrow_back` icon above the header of a detail page, back to its list |
| `.ep-menu-item-selected` | selected item of a single-choice menu (`role="menuitemradio"`): primary check and semibold label; unselected items keep an invisible check so labels align |
| `.ep-menu-heading` | small muted heading above a group of menu items |

Page structure:

```html
<div *transloco="let t" class="ep-page">
  <header class="ep-page-header">
    <div>
      <h1>{{ t('guests.title') }}</h1>
      <p>{{ t('guests.description') }}</p>
    </div>
    <div class="ep-page-actions">…</div>
  </header>
  …
</div>
```

## Shared UI

| Component | Use for |
|---|---|
| `<app-loading-state [label]>` | loading a whole collection or region; appears after 300 ms so fast loads do not flicker; `role="status"` (set `[live]="false"` only for static examples) |
| `<app-empty-state icon title description>` + projected action | collection or section without content; project the next step (e.g. "Add guest") |
| `<app-error-state title description [traceId]>` + projected action | failed load; project "Try again"; `role="alert"` (set `[live]="false"` only for static examples) |
| `<app-status-badge tone dot>Text</app-status-badge>` | statuses (`neutral`, `info`, `success`, `warning`, `error`) |
| `ConfirmationDialogService.confirm({ title, message, confirmLabel, tone })` | confirming an action; emits `true` only when confirmed |
| `NotificationService.success / info / warning / error(message)` | short feedback after an action; errors stay until dismissed and are announced assertively |
| `matchesSearch(query, ...texts)` (`shared/text`) | client-side search that ignores case and diacritics, including "đ" / "dj" |
| `<app-table-filter [options] labelKeyPrefix [label] [(value)] [compact]>` | the status filter of a table toolbar: toggle buttons where there is room, a dropdown below 640px; a further filter beside it (the guests' category and meal) is `compact`, always a dropdown |
| `<app-setting-action [title] [description] [label] [tone] [disabled] [running] (action)>` | a settings row with one action and its progress state (sign out other devices, activate or deactivate, delete); `tone="danger"` is the red text button of the dangerous actions at the bottom of a detail page, always confirmed by the owner first; no `label`, no button (a row that only informs) |
| `<app-avatar [name] [size]>` | initials of a person (`sm`, `md`, `lg`), decorative (`aria-hidden`): the name is next to it or in its control's label; in an icon button use `.ep-avatar-button` |
| `<app-account-menu>` (`core/layout`) | the signed-in account in the header: initials button ("Account: name"), then who is signed in, Profile, Sign out; with `preferences` (the header sets it on a phone) also the Theme and Language submenus |
| `<app-language-menu>`, `<app-theme-menu>` (`core/layout`) | the language and theme choice on pages without an account: the language on every page outside the shell (public site, sign-in, error page), both in the staff header |
| `<app-team-manager [client] heading description [roles] defaultRole roleHintKeyPrefix inviteTitle inviteText [addsExistingAccounts] [canInvite] [memberLinkBase]>` (`core/teams`) | a whole team (venue team, event collaborators, a venue's team in the admin portal): loads it, invites, resends, changes roles, removes and revokes through a `TeamClient` built by the portal's API (`VenuesApi.team()`, `EventsApi.team()`, `AdminApi.venueTeam()`), and shows it in `app-team-table` |
| `<app-team-table heading roleKeyPrefix [members] [invitations] [memberLimit] [roles] ownerRole [canManageMembers] [canManageInvitations] (invite) (roleChange) (remove) (revoke)>` + `teamActions` content | the presentation of every team (inside `app-team-manager`, and directly for the organizer handover and admin views): members and pending invitations in one table with Member, Role and Status columns and a row menu, seats taken in the header; confirms removing, revoking and granting `ownerRole`; the own row has no actions; the parent loads the team (`Team` in `team.types.ts`) and performs the requests. `ownerHandover()` maps an event's organizers and handover invitation to its rows |
| `TeamInviteDialogComponent` with `TeamInviteDialogData` | inviting into any team: role choice (skipped for a single role) with a hint, then the link shown once in `<app-invitation-link [link] canRevoke (revoke)>` for copying; shows the API problem (full team, daily limit) in the dialog |
| `<app-hall-list [client] [canManage] [hallLink]>`, `<app-hall-workspace [client] [hallId] [canManage] [listLink]>` (`core/venues/halls`) | the halls of a venue and one hall (details, scheme editor, deletion) in the venue and admin portals; a `HallsClient` from the portal's API performs the requests |
| `<app-hall-editor [scheme] [canEdit] [canMarkUnused] [saving] (save) (markUnused)>` | scheme editor of a hall or of an event's copy (`HallScheme`): gridstack grid on tablet and desktop (pressing an item selects it, also when dragging; Escape or a click on an empty spot clears the selection; "Seats on tables" shows the seats on the tables, off by default and kept per device, also on the read-only map), arrow-key moves on the grid and the item list (closed by default on every screen, opened with a disclosure button) with an edit dialog, saved as a whole with a version check; for an event's copy, unused tables are dashed and faded and left out of the totals, a table's name for the event is in the list and tooltip, and `canMarkUnused` adds "Mark as not used" to the list and selection (applied right away, the draft keeps its own edits); gridstack's stylesheet is the non-injected `gridstack.css` bundle, loaded by the editor |
| `<app-event-hall-section [halls] [client] [canManage] [layoutsLink] (changed)>`, `<app-event-layout-workspace [client] [layoutId] [canManage] [eventLink]>` (`core/events/layout`) | an event's halls on its venue and admin pages (a link list to each hall's layout, "Add hall", removal in the row menu) and one hall's layout screen (newer hall scheme, the copy in the scheme editor, then the dangerous actions: reset to the hall scheme, keeping the organizer's choices, and removal from the event); an `EventLayoutClient` from the portal's API performs the requests |
| `<app-hall-map [columns] [rows] [items] [showSeats] [selectable] [selectedId] [legend] (pick) (clear)>` | the scheme for reading (CSS grid, no library): coordinators, phones, organizers, later guests; cells never shrink below `--ep-hall-cell-min`, so a phone scrolls the map sideways. `selectable` makes saved tables buttons (click, Enter, Space) that emit `pick`; the parent marks the picked one with `selectedId` and shows it in an `.ep-selection-bar`, and `focusTable(id)` brings a table picked in a list into view. A click on an empty part of the map and Escape in the map emit `clear` (the focus stays); the bar's × and Escape in the bar clear too and move the focus back to the table on the map, since the bar disappears. `legend` explains the marks present on the map (special table, not used, more guests than seats), drawn as items. Items of an event's copy may carry `guests` and `seats`: a table then shows its seats as "taken/most" and, with more guests than seats, is marked in the warning color and always shows the numbers, so the warning is never only a color |
| `EventGuestDialogComponent` with `EventGuestDialogData` (`features/event/components`) | adding, copying, editing and (for viewers) showing a guest: the category suggests seat and meal, a name already on the list is pointed out, not refused; "Add and enter another" keeps the category and status, reports every save to the page through `saved` and announces the guest in the dialog's status line |
| `<app-event-table-plan [layout] [guests] [canEdit] [canSeat] [hallInNames] [busy] (rename) (toggleUse) (addGuests) (seatGuest)>`, `EventTableNameDialogComponent` (`features/event/components`) | the organizer's tables (seating page, one per hall; with several halls `hallInNames` names tables with their hall, "Terrace · 1"): the hall's map with its legend and a picked table with its actions and its guests, and the table list (seats taken) behind `.ep-disclosure`, closed by default (a table picked there is shown on the map), with the same actions in a menu; owners and editors name a table for the event, mark it as not used (not while guests sit there), add guests and move them, the page performs the requests. The page passes the layout with the seats taken from the guest list (`withOccupancy`, `features/event/data-access/guest-seating.ts`), so the map follows every change at once |
| `EventSeatDialogComponent`, `EventTableGuestsDialogComponent` (`features/event/components`) | seating guests (plan 8.5): the first seats, moves or takes off one or several guests (guest list row and selection, a guest of a picked table), with the tables by hall and their free seats; the second checks guests without a table for one table, with a search. Both allow more guests than seats with an `.ep-text-warning` and keep the choice when saving fails |
| `requiredText`, `emailAddress` (`shared/forms`) | required text that is not whitespace alone; an email address by the same rule as the API |
| `EventDraftDialogComponent` with `EventDraftDialogData`, `announceCreatedEvent()` (`core/events`) | creating and editing an event draft in the venue and admin portals (name, date, venue, optional organizer email); the portal passes the requests |
| `confirmLeavingUnsaved` (`core/routing`) with `UnsavedChanges` | `canDeactivate` guard of a page that implements `hasUnsavedChanges()` (the hall editor); the page also warns on `beforeunload` |
| `problemMessage(error, transloco)` (`core/http`) | the message of a failed action: the API's translated `detail`, else "The change was not saved" |
| `toDateOnly`, `fromDateOnly`, `dateOnlyFormat` (`shared/date`) | API calendar dates (`"yyyy-MM-dd"`): convert to and from a datepicker value and format without shifting a day |

Entity screens follow one shape (plan 16.7.2): a list page is a table with search, status filter and the primary action at the top right, and a row opens the detail. A detail page shows, in this order, the header (name and status), the details form, table sections (e.g. the team) and the dangerous actions at the bottom.

For a quick local refresh use a small inline spinner; for actions use the async button. A failure that blocks a page is an `app-error-state`, not a notification.

The `/design-system` page is split into one component per area (`features/design-system/sections/`), each framed by `app-ds-section` and `app-ds-example`. Add new shared components and patterns to the matching section.

## Layout

```text
AppShellComponent
├── skip link
├── AppHeaderComponent       toggle · product ········· workspace switcher · account (theme, language inside)
└── mat-sidenav-container
    ├── SideNavigationComponent   Venue, Event, Administration sections, Profile, rail mode
    └── <main id="main-content">  routed page
```

- At 960px and wider: persistent navigation (240px) that collapses to a 64px icon rail; the choice is remembered.
- The header toggle and all navigation icons share one vertical axis: the middle of the collapsed rail (`--ep-sidebar-collapsed-width / 2`). Icons line up with the header icon and do not shift when the navigation collapses; section headings start where the icons start.
- Below 960px: overlay drawer opened by the menu button, closed after navigating.
- With the persistent navigation (expanded or rail), the header's brand area is always as wide as the expanded navigation: the short divider sits right above the navigation's edge, with the product name right-aligned before it (12px gap). The header looks the same in both states, so nothing in it moves when the navigation is toggled. On a phone, the divider follows the product name.
- The header ends with the theme and language buttons, then (signed in) the account initials; the language label hides below 768px. On a phone (below 480px, the header's narrow layout) a signed-in header moves theme and language into the account menu, so the workspace switcher keeps its room. Pages without an account always show both buttons. The profile also holds the theme and language of the device.
- Below 480px the header hides the product name, so the workspace switcher keeps its room (the icon stays as the link home).
- Navigation items have an icon and a label, `aria-current="page"` when active, tooltips in rail mode ("Section · Item" when there are several sections, since every section has an overview), and labels that stay available to screen readers.
- A section heading is one 40px row: the kind (semibold, muted) and the selected venue or event (shortened, full text on hover). With several sections it is a button with `aria-expanded` and a chevron that collapses the section; the rail shows every icon and separates sections with dividers.
- Show only navigation for features that exist in the current phase (plan 14.2); event navigation will follow the event's enabled modules.

The header's theme and language buttons and account menu (who is signed in, Profile, Sign out; on a phone also Theme and Language) are part of every signed-in page, and the product name links to `/` (the start page). The side navigation is the same for the whole account (plan 16.7.2): the Venue, Event and Administration sections the account has access to, always in this order, and Profile at the bottom. Moving between a venue, an event and administration does not change it; only the selected venue or event changes. `app-context-switcher` at the end of the header selects that: the button names the current place and the menu groups Venues (each venue, with the city), Events (each event, upcoming first, with the date) and Administration. A menu with more than eight places starts with a search field. It appears for every account that works somewhere; the list is loaded again when the menu opens. Pages without an account (staff links) set `[signedIn]="false"`.

Layouts per area (docs/ARCHITECTURE.md lists the URLs):

| Layout | Used by | Contents |
|---|---|---|
| `AppShellComponent` | every signed-in page, one instance: admin, venue and event portals, profile | header with navigation toggle and workspace switcher, side navigation (sections by access, Profile), main |
| `PublicLayoutComponent` | landing, privacy, terms | product header (Sign in), main, footer with legal links |
| `AuthLayoutComponent` | sign-in (email and code), link from the email, name after the first sign-in, invitation | product name and a centered card |
| guest page | `/e/:publicToken`, `/i/:invitationToken` | mobile-first page in plain HTML and tokens, no Angular Material; later themed by the event |
| staff page | `/s/:staffToken` (reception, kitchen) | `AppHeaderComponent` with `[signedIn]="false"` (theme and language buttons, no account menu, product name not a link) and the role as portal name; PIN card, then the reception or kitchen view in `.ep-page` |

Shells start with `<a class="ep-skip-link">` to the main landmark.

## Accessibility

WCAG 2.2 AA minimum:

- accessible names for all controls; decorative icons `aria-hidden="true"`
- visible focus (2px outline via `_base.scss`), logical tab order, focus trapped and restored by dialogs
- text contrast 4.5:1, UI component and state contrast 3:1
- status never by color alone (badges carry text; selected items show a check or weight change)
- text links (a name in a table, a phone or email, a link in a sentence) are the primary color and underlined, from `:where(a[href])` in `_base.scss`; an anchor styled as something else (button, link list row, navigation, brand) sets its own color and `text-decoration`, which wins because the base rule has no specificity
- keyboard or menu alternatives for drag and drop and graphic seating maps
- `role="status"` / `role="alert"` for asynchronous states (built into the shared state components)
- reduced motion respected globally

## Verification Checklist for UI Changes

- 390px phone width and desktop width, no horizontal page scroll
- light and dark theme
- `sr-Latn` and `en` (Serbian text is often longer)
- keyboard only: reach, operate and leave every control
- loading, empty and error states render correctly
- `/design-system` updated when a shared component or pattern changes
