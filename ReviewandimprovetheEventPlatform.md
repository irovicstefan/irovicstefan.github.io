Review and improve the Event Platform as it is implemented today: find and fix real problems, improve the UI/UX where there is clear room for it, and refactor or reorganize code where that makes the product better. This is a quality pass on existing functionality, not a new feature.

Optional focus for this run: "last 3 commits : event layout seating plan"

## Budget
My usage limit is tight, and you cannot see it, so work in small steps where stopping at any point loses little:
- Scope: review only the focus area above. If the focus is empty, do not review the whole product: name the 2–3 areas most worth reviewing, with one sentence each, and stop.
- Do not use subagents or parallel reviewers. Do the review yourself.
- Read only the files of the area in scope; no repository-wide scans.
- Browser: walk only the flows in scope, once at 390px and once at desktop. Check the dark theme only on screens you change. Take screenshots only when you need to look at something.
- Report at most 10 items, highest impact first. Then stop and wait, even if I said to implement directly.
- Implement one group at a time (for example bugs 1–3). After each group, run the builds and tests once, write a two-line status (done / remaining) and wait for "continue".

## Before you start
- Read AGENTS.md (root, event-platform-web/, event-platform-api/) and the web docs (docs/ARCHITECTURE.md, docs/UI_ARCHITECTURE.md). They are binding.
- Use EVENT_PLATFORM_PRODUCT_AND_BUSINESS_PLAN.md as the product source of truth, starting with the chapters for the area in scope. If the plan and the code disagree, report it; do not silently pick one.
- Work out what is actually implemented (routes, pages, API endpoints, plan status markers). Review only that. Planned or "under construction" features are out of scope.

## What counts as a problem worth fixing
Fix it if a real user, using a shipped feature normally, would run into it, or if it breaks a stated rule:
- wrong behavior, wrong data, a broken flow, a missing or misleading error, state that gets lost
- security, privacy and authorization rules from the plan and AGENTS.md (resource-based authorization, minimal public data, no personal data in logs)
- data integrity under normal shared use, e.g. two team members editing the same thing
- missing required UX states (loading, empty, error, disabled, submitting), broken layout at 390px, keyboard or screen-reader problems, poor contrast in dark theme
- hardcoded user-facing text, a missing translation, or Serbian text that reads unnaturally
- inconsistency between places that should behave the same: the same pattern solved differently, the same action named differently, different confirmations

Do not fix made-up problems. Skip scenarios that need unusual or contrived behavior, such as "the user clicks sign-in and quickly presses back", unless they corrupt data, leak data or lock the user out. Do not add defensive code, retries, guards or abstractions for situations that cannot realistically happen. If you are unsure whether something is real, reproduce it first. If you cannot reproduce it, leave it out or list it as a question.

## UI/UX improvements
The users are non-technical organizers and venue staff, often on a phone or tablet. Look for:
- unclear wording, missing guidance, unnecessary steps, confusing order, weak feedback after an action
- actions that are hard to find or too easy to trigger by mistake
- screens that do not follow the entity-screen pattern (list → detail → dangerous actions at the bottom)
- places that should use an existing shared building block (app-team-table, the shared dialogs, app-error-state, the .ep-* patterns) but do not

Improve through the design system. When a pattern is missing, add it once globally (token, .ep-* pattern or shared/ui component), show it in /design-system, then use it. Do not solve it locally in one feature.

## Refactoring and reorganization
- You are free to refactor anything that clearly improves correctness, clarity or maintainability: naming, responsibilities, layer boundaries, duplicated logic, dead code, misplaced files, stale comments, outdated docs.
- Treat the database as if it does not exist yet. There are no production data to protect. If the data model, entity names, constraints or relationships should be different, change them. You may propose replacing the existing migrations with one clean initial migration. Do not create or apply migrations yourself: tell me the exact command to run (from the repo root, with full -p/-s paths).
- API contracts between the API and the web app may change too; update both sides together.
- Follow AGENTS.md: no speculative abstractions, no new layers, stores, facades or generic CRUD without a concrete need. Promote code to shared only when it is reused for real. Keep each refactor scoped to a real benefit, and say what that benefit is.

## How to work
1. Audit first. Look at the code, run the app (API against a throwaway database, Mailpit for email, web dev server) and use the features in a browser at 390px and at desktop width, in light and dark theme, with the keyboard. Use synthetic data only; never copy anything from old-web/.
2. Report before changing code. Give a prioritized list in three groups: bugs, UX improvements, refactors. Each item gets one line on what is wrong, why it matters (who is affected and how), where it is (file links), the proposed fix and its size. Mark anything that changes product behavior or the plan as needing my decision. Then wait for my go-ahead, unless I already said to implement directly.
3. Implement in coherent steps. Keep changes minimal and production-ready. Update the plan (in Serbian), README and docs when behavior or structure changes. Keep both translation catalogs complete.
4. Verify. Run `dotnet build` with no warnings, `npm run build` with no errors or budget warnings, and the existing tests. Recheck the changed flows in the browser as in step 1. Do not write new automated tests unless I ask. Clean up throwaway databases, processes and test emails afterwards.
5. Final summary: what changed and why, the decisions you made, what you verified and how, anything you deliberately left out, and open questions. Do not commit.