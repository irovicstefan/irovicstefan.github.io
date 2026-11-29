# AGENTS.md

Root instructions for the Event Platform repository. More specific `AGENTS.md` files in subfolders add to these rules.

## Repository

```text
irovicstefan.github.io/
├── AGENTS.md, CLAUDE.md
├── README.md                                     # how to run the API and the web app
├── EVENT_PLATFORM_PRODUCT_AND_BUSINESS_PLAN.md   # product, business and technical plan (Serbian)
├── event-platform-api/                           # ASP.NET Core API (.NET 10)
├── event-platform-web/                           # Angular app, see event-platform-web/AGENTS.md
├── old-example/                                  # DataBobIQ, reference project (read-only)
└── old-web/                                      # original static wedding prototype (read-only)
```

The business plan is the product source of truth: user roles, the generic `Event` model, MVP scope, multilingual support, privacy rules and the technical direction (chapter 16; hosting decision in 16.6). Read the relevant chapter before implementing a feature. When the plan and the code disagree, point it out instead of silently picking one.

## General Rules

Before changing code, inspect the relevant project and the nearby implementation.

Prefer:

- simple, production-ready solutions
- idiomatic framework usage
- clear ownership and responsibilities
- existing project conventions over new abstractions

Do not introduce speculative abstractions, unnecessary layers, brittle workarounds or unrelated refactors. If a request would require a poor architectural choice, explain the issue and propose the smallest clean alternative.

## Language

- Code, comments, commit messages, README files and docs: English.
- The business plan is written in Serbian; keep edits to it in Serbian.
- User-facing UI text is never hardcoded; it comes from translation catalogs (see `event-platform-web/AGENTS.md`).

## Context and Token Efficiency

- Inspect only the files and code paths relevant to the task; prefer targeted searches over broad scans.
- Do not read build output, `node_modules`, `bin`, `obj`, `dist`, caches or generated files unless required.
- Limit command output to the relevant part.
- Use subagents only when parallel work clearly reduces total work.
- Keep final responses concise: changes, important decisions, validation results.

## Frontend

`event-platform-web/` follows `event-platform-web/AGENTS.md` and its `docs/`. Do not duplicate frontend rules here.

## Backend

`event-platform-api/` follows [its own AGENTS.md](event-platform-api/AGENTS.md) and the plan (chapters 16–18):

- Modular monolith on .NET 10 with EF Core and PostgreSQL; no microservices.
- All endpoints live under `/api` (the web dev server proxies `/api`; in production the API and the Angular build share one origin).
- Errors are RFC 9457 problem details with a stable, language-independent `code` and a `traceId`; the web app translates by `code`.
- Respect `Accept-Language` (sent by the web app) for server messages and exports.
- Resource-based authorization on every non-public endpoint; never trust roles or IDs from the client.
- Public guest endpoints return only the minimal data needed; never the full guest list.

## Reference Projects

`old-example/` (DataBobIQ) and `old-web/` are reference material only:

- do not modify them
- do not copy their business logic; reuse ideas and generic infrastructure deliberately
- the current Event Platform code always takes precedence

`old-web/` contains real guest names from a private event. Never copy names, seating or other personal data from it into code, fixtures, demo data or tests; use synthetic data.

## Scope Discipline

Work only in files relevant to the task. Keep responsibilities in the right project and layer. Promote code to shared infrastructure only after real reuse exists.

## Testing (temporary policy)

Do not write new automated tests (including `*.spec.ts`) unless the user asks for them. Validate changes with builds, existing tests and manual checks. Keep existing tests passing and do not delete unrelated tests.

## Definition of Done

- the change fits the current architecture and conventions
- responsibilities are in the correct project and layer
- no unnecessary workaround or abstraction was introduced
- relevant builds and existing tests pass
- the result is production-ready and maintainable
