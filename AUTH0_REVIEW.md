# Auth0 first delivery: review

Status: **accepted from the code side** after three review rounds against [AUTH0_IMPLEMENTATION_PLAN.md](AUTH0_IMPLEMENTATION_PLAN.md).

The last open item (request localization before the exception handler, so `500` responses use the request language) is fixed in `EventPlatform.Api/Program.cs`. The API builds with 0 warnings; `/api/auth/me` returns `401` in Serbian for `Accept-Language: sr-Latn`, anonymous logout returns `302` to `/`, and login without Auth0 settings returns `302` to `/login?code=AUTH_UNAVAILABLE`. Production without Auth0 settings stops at startup.

Owner decisions recorded in `event-platform-api/AGENTS.md`: development settings live in the git-ignored `appsettings.json`, and the owner creates and applies EF migrations.

Remaining operator work (see the README):

1. Auth0 tenant: Regular Web Application, callback `http://localhost:4200/api/auth/callback`, logout `http://localhost:4200/`, database connection with verified email, `google-oauth2` with our own Google client, Serbian and English enabled.
2. Fill `Auth0:Domain`, `Auth0:ClientId` and `Auth0:ClientSecret` in the local `appsettings.json`.
3. `docker compose up -d db`, create the `InitialAuth` migration and apply it.
4. Sign in once with two accounts, then run `event-platform-api/dev/seed-dev.sql` with their user IDs.
5. Live acceptance checks from the plan in the browser, including whether Auth0's Serbian page is in Latin or Cyrillic script.
