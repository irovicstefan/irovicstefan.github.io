# Night plan — 12.12.2026

Work order for Claude, started by scheduled prompts in the open Claude Code session (VS Code). One task per slot; a slot starts only when the previous task is finished, so times are "not before".

| Slot | Task |
|---|---|
| 00:30 | T1 — Theme and language back in the header |
| 01:00 | T2 — Organizer seating: clearing the table selection |
| 01:30 | T3 — The organizer no longer changes the event date |
| 02:00 | T4a — Several halls per event: model, migration, API |
| 02:30 | T4b — Several halls: venue and admin event pages, draft dialog |
| 03:00 | T4c — Several halls: the venue/admin layout page of one hall |
| 03:30 | T4d — Several halls: the organizer's seating page |
| 04:00 | T4e — Several halls: plan and docs, full check, morning report |

## Rules for every task

- Read this file and `NOCNI_IZVESTAJ.md` (the morning report) first. If an earlier task is marked unfinished there, finish it before starting the new one.
- Follow `AGENTS.md` (root, `event-platform-web/`, `event-platform-api/`), `event-platform-web/docs/ARCHITECTURE.md`, `event-platform-web/docs/UI_ARCHITECTURE.md` and the plan (`EVENT_PLATFORM_PRODUCT_AND_BUSINESS_PLAN.md`, edits in Serbian, never run prettier on markdown).
- **No commits, no pushes.** Everything stays in the working tree for the owner's review. Never stage or touch `old-example/` or `ReviewandimprovetheEventPlatform.md`.
- No new automated tests. Both translation catalogs complete (`sr-Latn` ends with `satisfies typeof en`); no hardcoded UI text; new patterns go to `/design-system`.
- Nobody can answer questions at night: when something needs the owner's decision, take the smallest safe choice or skip it, and write the question in the report.
- Done means: `dotnet build` with 0 warnings (when the API changed), `npm --prefix event-platform-web run build` without errors or budget warnings, `npm --prefix event-platform-web test -- --watch=false`, prettier check on the changed code files, and a browser check of the changed flows at 390px and desktop (dark theme on changed screens).
- Browser checks run on a throwaway setup, never on the owner's processes (API on 5249, `ng serve` on 4200 — do not stop them):
  - DB `ep_verify` created from `dotnet ef dbcontext script -p event-platform-api/EventPlatform.Infrastructure -s event-platform-api/EventPlatform.Api -o <scratchpad>/schema.sql`, applied with `docker exec -i irovicstefangithubio-db-1 psql -U event_platform -d ep_verify`;
  - API: `env ASPNETCORE_ENVIRONMENT=Development ASPNETCORE_URLS=http://localhost:5299 PublicOrigin=http://localhost:4300 "ConnectionStrings__Default=Host=localhost;Port=5432;Database=ep_verify;Username=event_platform;Password=event-platform-local" Auth__BootstrapAdminEmail=admin@verify.test dotnet run --no-build --no-launch-profile --project EventPlatform.Api` (from `event-platform-api/`);
  - web: `./node_modules/.bin/ng serve --port 4300 --proxy-config <scratchpad>/proxy.json` (proxy `/api` → `http://localhost:5299`);
  - sign-in codes from Mailpit (`http://localhost:8025/api/v1`), synthetic `*@verify.test` accounts only;
  - Playwright scripts in the scratchpad `pw/` folder (`ui-seating.mjs`, `ui-review.mjs`, `ui-layout.mjs` are good starting points);
  - afterwards: stop only the processes you started, `DROP DATABASE ep_verify WITH (FORCE)`, delete the `to:verify.test` mails, remove `state-*.json`, `schema.sql`, `proxy.json` and screenshots.
- At the end of each task append its result to `NOCNI_IZVESTAJ.md` (Serbian): done / unfinished, what changed and why, decisions, what was verified, open questions.

## T1 — Theme and language back in the header (00:30)

The account menu (initials in the header) currently holds who is signed in, Profile, Theme ▸, Language ▸ and Sign out (commit 1eaa173, plan 16.7 "Meni naloga i profil", 11.12.2026).

Decision of the owner (12.12.2026):
- Tablet and desktop: the theme and language buttons are back in the header, next to the account initials (as before 1eaa173, using the existing `theme-menu` and `language-menu` components). The account menu then holds only who is signed in, Profile and Sign out.
- Phone (below the header's narrow breakpoint): theme and language stay in the account menu, so the place name in the header is not cut short.
- Pages without an account keep their buttons as now.

Update plan 16.7 ("Meni naloga i profil") and `docs/UI_ARCHITECTURE.md`. Check: header at 390px and 1280px, light and dark, keyboard through the header and the menus.

## T2 — Organizer seating: clearing the table selection (01:00)

On "Raspored sedenja" (`features/event/components/event-table-plan`) a picked table can be cleared only with the × in the selection bar. The venue's editor clears the selection with a click on an empty part of the scheme or Escape (commit cd75a2a). Make the organizer's map behave the same:
- a click on an empty part of the map clears the selection;
- Escape on a picked table (or in the selection bar) clears it; the focus stays where it was.

Keep it in `app-hall-map` (selectable mode, e.g. a `cleared` output) so the design system example behaves the same, and update the design-system hint and `docs/UI_ARCHITECTURE.md`.

## T3 — The organizer no longer changes the event date (01:30)

Decision of the owner (12.12.2026): the date is agreed with the venue. The venue owner and the admin change the date, before and after the organizer accepts the invitation. The organizer does not change the date; the name stays with the organizer after acceptance (as now).

- API: `PUT /api/events/{eventId}` (organizer) takes the name only. The venue's and admin's event update accepts the date always and the name only until the event has an owner (today both are refused with `EVENT_HAS_OWNER` after acceptance: `IVenueEventStore.UpdateAsync`, `VenueEventService`).
- Web: event settings show the date read-only with a note to ask the venue; the venue and admin event pages let the owner/admin change the date after acceptance (the name stays read-only there after acceptance).
- Update plan 19.1 ("Brisanje, deaktivacija i pristup": "Naziv i datum nacrta…"), EVT-09 where it mentions the date, and the docs.

## T4 — Several halls per event

Owner's request: a venue may have several halls (e.g. two floors), and several or all of them can be given to one event. The owner asked for the implementation tonight and allowed creating **and applying** the migration in this case.

### Design

- **Model.** `EventLayout` becomes one copy per event and hall: own `Id` (PK), `EventId`, `HallId`, `HallVersion`, `Columns`, `Rows`, `Version`, `CopiedAtUtc`, soft-deletable (`DeletedAtUtc`, `DeletedByUserId`), unique (`EventId`, `HallId`) among non-deleted rows. `EventLayoutItem` belongs to its layout (`EventLayoutId` instead of `EventId`). Version, retake and "not used"/name stay per layout as today.
- **Rules.** The venue owner and the admin add halls of the event's venue to the event and remove them (removal soft-deletes the copy with its tables; later refused while guests are seated, P1-11). An event may have no hall. Per hall copy: scheme save, newer scheme of the same hall (keeps the organizer's choices), item limit 150. "Change hall" disappears: add the other hall and remove the old one. Table labels are unique within a hall only, so the UI always names a table with its hall when there is more than one hall ("Terasa · 1").
- **Locks.** Event row first, then the layout/hall as today (`RowLocks`).
- **API** (venue `/api/venues/{v}/events/{e}`, admin `/api/admin/events/{e}`, same shapes):
  - `GET …/layouts` → `EventLayouts { eventId, layouts: EventLayoutDetail[], itemLimit }` (empty list when none);
  - `POST …/layouts` `{ hallId }` → adds the hall's copy (409 `EVENT_LAYOUT_CHANGED` when the hall is already there);
  - `PUT …/layouts/{layoutId}` `{ version, columns, rows, items }` → scheme save;
  - `POST …/layouts/{layoutId}/retake` `{ version }` → newer scheme of the same hall;
  - `DELETE …/layouts/{layoutId}` → removes the hall from the event;
  - `PUT …/tables/{tableId}/unused` `{ isUnused }`;
  - organizer `/api/events/{e}`: `GET …/layouts`, `PUT …/tables/{tableId}/unused`, `PUT …/tables/{tableId}/name`.
  - Every change answers with the whole `EventLayouts`, so a client replaces its state at once.
  - Event creation takes `hallIds` (none, one or several; the only hall of a venue is chosen automatically). `VenueEvent.halls: EventHallSummary[]` (hall id and name, tables and seats in use) replaces `layout`.
- **Migration** `EventHalls`: `dotnet ef migrations add EventHalls -p event-platform-api/EventPlatform.Infrastructure -s event-platform-api/EventPlatform.Api`, then edit it so existing rows survive (new `id` filled with `gen_random_uuid()`, items get their layout id from `event_id`, no column defaults left), then `dotnet ef database update -p event-platform-api/EventPlatform.Infrastructure -s event-platform-api/EventPlatform.Api` (the owner's dev DB). The owner's API on 5249 needs a restart afterwards: say so in the report.
- **Web.**
  - Draft dialog: halls as a multiple choice (none = "Choose later").
  - Venue/admin event page: "Halls" section with one `.ep-link-list-row` per hall (summary, link to its layout, ⋮ "Remove from event" with confirmation) and "Add hall" (dialog with the venue's halls not yet added).
  - Layout page per hall: `/venues/:venueId/events/:eventId/layouts/:layoutId` and `/admin/events/:eventId/layouts/:layoutId` (header with the hall, newer scheme, editor, "Remove from event" as the dangerous action at the bottom); the old `…/layout` route goes away.
  - Organizer "Raspored sedenja": one section per hall (`app-event-table-plan` per layout), totals over all halls in the page header; names with the hall when there are several halls.
  - Design system and docs follow.

### T4a (02:00) — model, migration, API

Application, Infrastructure and Api changes, the migration (created, edited for existing rows, applied to the dev DB), problem texts in both `ProblemMessages*.resx`, README where it mentions halls/layouts. Verify the endpoints against `ep_verify` with a script (roles: venue owner, coordinator read-only, admin, organizer owner/editor/viewer; conflicts; removal; retake keeping choices; event creation with 0/1/2 halls). The web build may break until T4b: note it in the report.

### T4b (02:30) — venue and admin event pages, draft dialog

Web contract types and clients (`core/events/layout`, `venues.api.ts`, `admin.api.ts`, `events.api.ts`), draft dialog with several halls, "Halls" section on the venue and admin event pages (add, remove, links), `VenueEvent.halls`. Web build green again.

### T4c (03:00) — layout page of one hall

Routes, `app-event-layout-workspace` per layout (newer scheme, editor, removal at the bottom), venue and admin pages.

### T4d (03:30) — organizer's seating page

Several halls on "Raspored sedenja", table names with the hall, totals; design-system example if a pattern changes.

### T4e (04:00) — plan, docs, full check, report

Plan in Serbian: 8.5 ("Raspored događaja", the role table), VEN-04, 17.2 (`EventLayout`, `EventLayoutItem`), 16.7 flows, 19.1 status. Web docs and README. Full browser walk of T1–T4 at 390px and desktop, light and dark, keyboard. Clean up. Finish `NOCNI_IZVESTAJ.md` with a short summary at the top (what is done, what to check first, the migration that was applied, open questions).
