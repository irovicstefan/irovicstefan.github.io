# Auth0 implementation plan

Status: The first delivery has API and Angular code. The operator configures the Auth0 tenant and Google client, creates and applies the initial migration, and can seed synthetic memberships by local user ID. See the [README](README.md). Live provider and database validation follow those steps. `/admin` is available to active accounts with the local `Admin` role. Product context is in the [business plan, sections 5, 16.6, 16.7 and 18.2](EVENT_PLATFORM_PRODUCT_AND_BUSINESS_PLAN.md) and [web architecture](event-platform-web/docs/ARCHITECTURE.md).

## First delivery

Users can register, verify their email, sign in, recover their password and sign out. They sign in with **email and password** (Auth0 database connection) or with **Google**. After sign-in, the web app opens their start page (an admin, venue or event portal, or `/account` without memberships) and shows only the events and venues they can access. The API enforces platform, event and venue permissions using PostgreSQL memberships. Use a few synthetic resources and memberships to exercise those boundaries before adding management screens.

Defer invitation acceptance, role-management UI, event and venue CRUD, publishing, guest lookup, and staff PIN sessions. The public landing and guest routes remain accessible without an account. The existing invite and staff prototype flows are outside this delivery and must not be presented as production access controls.

## Architecture

1. Angular entry points at `/login` and `/register` start a top-level browser redirect. ASP.NET Core starts the OpenID Connect authorization-code flow with Auth0 Universal Login. Use an Auth0 **Regular Web Application** and the supported ASP.NET Core SDK. Enable two connections: the database connection (email and password) and `google-oauth2` with our own Google OAuth client (Auth0 developer keys are for testing only). Auth0 hosts the credential forms, signup and password recovery. Keep the app's URLs, i18n and design system for navigation and error states.
2. The .NET callback validates the OIDC response and requires verified email before issuing a session (Google accounts arrive verified; database accounts verify through Auth0's email). Create or update the local user idempotently by `(issuer, subject)` from validated claims, backed by a unique database constraint. Provisioning runs only in the callback, not on every request. Email is contact data. A changed email keeps the same local identity, and matching email addresses never merge accounts: the same person signing in with Google and with a password is two local users. New accounts receive no elevated roles or memberships. Disabled local users cannot start or continue a session.
3. ASP.NET Core issues a same-origin `HttpOnly` session cookie with `SameSite=Lax` (`Strict` would drop the cookie on the first request after the Auth0 redirect). Session lifetime: 14 days sliding with an absolute maximum of 30 days. Angular reads session data through `/api/auth/me`. Auth0 handles credentials. Do not save provider tokens in the cookie (`SaveTokens = false`) when the app has no further use for them. Keep the business API and Angular behind the existing same-origin `/api` proxy in development and behind Caddy in production.
4. **Callback cookies.** The OIDC handler's correlation and nonce cookies must survive the return from Auth0. Use `response_mode=query` with the authorization-code flow so these cookies can stay `SameSite=Lax` on `http://localhost:4200`. If `form_post` is kept, the cookies must be `SameSite=None; Secure` and development must run over HTTPS.
5. **Challenge schemes.** The cookie scheme is the default authenticate and challenge scheme. For `/api` requests its `OnRedirectToLogin` and `OnRedirectToAccessDenied` events return `401` and `403` problem details instead of redirecting. Only `GET /api/auth/login` (and logout) invoke the OIDC scheme. An `[Authorize]` API endpoint must never answer with a redirect to Auth0.
6. **CSRF.** Use ASP.NET Core antiforgery with Angular's built-in XSRF support. The server sets a readable (non-`HttpOnly`) `XSRF-TOKEN` cookie for authenticated sessions and validates the `X-XSRF-TOKEN` header on every cookie-authenticated `POST`, `PUT`, `PATCH` and `DELETE`. Angular `HttpClient` sends the header automatically for same-origin writes. The logout form posts the same token as a hidden field.

### Project structure

Three projects in `event-platform-api/`, with the dependency direction used by DataBobIQ:

```text
EventPlatform.Api ------------> EventPlatform.Application
EventPlatform.Api ------------> EventPlatform.Infrastructure
EventPlatform.Infrastructure -> EventPlatform.Application
```

- `EventPlatform.Api` (rename of the current template project, remove WeatherForecast): `Program.cs`, controllers per feature (`Controllers/Auth`, `Controllers/Events`, `Controllers/Venues`, `Controllers/Admin`), request models and request mappings, authentication setup, problem details and the exception handler.
- `EventPlatform.Application`: entities, `Result` / `AppError`, feature services (`Features/Access`, `Features/Auth`, `Features/Events`, `Features/Venues`), response mappings and the persistence ports.
- `EventPlatform.Infrastructure`: EF Core with Npgsql, entity configurations, migrations, repositories and the unit of work.

Modules are folders inside these projects, not separate projects. Reuse DataBobIQ's thin controllers, request → command → service → `Result` flow, `AppError` catalog and problem details as patterns. Do not reuse its Auth0 JWT setup, per-request user provisioning, claims transformation, CORS or SQL Server specifics. Add a stable `code` member to problem details (DataBobIQ omits it) and localize `title` and `detail` by `code` according to `Accept-Language`. Map unique violations from `PostgresException.SqlState == "23505"`. Take the local user from the validated session and the permissions from our database.

## Role and resource model

| Scope | Data | Initial permissions |
| --- | --- | --- |
| Platform | `AppUser` with optional `Admin` role and active status | Admin access requires an active account with this role. The role alone grants no access to private event content. |
| Event | `EventMembership` unique on `(EventId, UserId)` | `Owner`, `Editor` and `Viewer` can read that event. Define separate edit and owner-only checks for future writes. Viewer is read-only. Billing, publication and ownership actions are reserved for the owner in this initial policy design. |
| Venue | `VenueMembership` unique on `(VenueOrganizationId, UserId)` | `Owner` and `Coordinator` can read that venue (business plan 5.2). Define separate settings and coordination permissions. Access to a venue does not grant access to unrelated events or private organizer data. |

The next delivery follows the [partner event flow](EVENT_PLATFORM_PRODUCT_AND_BUSINESS_PLAN.md#71-standardni-tok-preko-partnerskog-restorana). An active venue owner can create a draft for their own venue. An active platform admin can create a draft for a selected partner venue. Either can invite the organizer, who receives the event's `Owner` membership on acceptance. Creating the draft grants the creator no event membership.

The organizer can prepare guest data and seating before paying. Venue users initially see basic event details and aggregate counts. After the event is activated by a confirmed payment or an approved complimentary pilot activation, the API grants operational access only to authorized active members of the linked venue. Platform admins need a separate event membership to access private event data. The initial implementation adds draft creation and ownership invitation acceptance, followed by manual activation and venue access checks.

Use one local ID per user. Memberships are independent across resources, so the same person can be an event owner and a venue coordinator. Use ASP.NET Core authorization policies and resource handlers. Check active account, membership and operation on the server against current database state so revoked rights take effect on the next request. Use Angular guards and navigation visibility for UX. Seed only synthetic resources in Development. Grant the first real admin explicitly through a controlled operator procedure after the account has a verified local identity.

## Initial HTTP contract

| Endpoint | Caller and behavior |
| --- | --- |
| `GET /api/auth/login` | Browser navigation. Optional `intent=signup` maps to Auth0's `screen_hint=signup`. Optional `lang` (`sr-Latn` or `en`, the app's current language) maps to Auth0's `ui_locales` (`sr` or `en`). Optional `returnUrl` accepts only local app paths (`Url.IsLocalUrl`, no `//` or `/\`) and defaults to `/`, where the web app picks the start page. Redirects to Auth0. |
| `/api/auth/callback` | OIDC middleware callback. Validates the response, provisions the local account and redirects to the allowed app route. Callback failures (cancelled login, unverified email, disabled account) return to a localized app error screen with a stable `code` in the query string, never the provider's raw message. |
| `GET /api/auth/me` | Returns `200` with `{ id, displayName, email, canAccessAdmin }` from the active session and local account. Anonymous or expired sessions receive `401`. Use `Cache-Control: no-store`. |
| `POST /api/auth/logout` | Top-level HTML form POST. An authenticated request needs a valid antiforgery token, including when the local account has been disabled. With an expired or missing local session, an exact match for the configured app `Origin` is required to continue to Auth0 logout. Other anonymous requests return home without changing session state. |
| `GET /api/events` | Returns `{ id, name, date, role }` for the current user's active event memberships. A new account receives an empty list. |
| `GET /api/venues` | Returns `{ id, name, city, role }` for the current user's active venue memberships. Together with `GET /api/events`, feeds the start page, the side navigation and the `/events` and `/venues` tables. |
| `GET /api/events/{eventId}` | Returns minimal event data only to a member with read permission. |
| `GET /api/venues/{venueId}` | Returns minimal venue data only to a member with read permission. |
| `GET /api/admin/access` | Angular uses it to gate the admin shell. Returns `204` for an active account with the local `Admin` role, `403` for an authenticated account without access, or `401` without a valid session. |

For JSON endpoints, return RFC 9457 `ProblemDetails` with stable `code` and `traceId`. Use `401` for missing or expired sessions, `403` for a disabled account or missing admin access, and `404` for inaccessible or missing event/venue IDs. An invalid antiforgery token returns `400`. An expired session or an authorization failure on a JSON request returns a status response without redirecting that request to Auth0. Only explicit browser navigation starts hosted sign-in.

## Angular changes in this delivery

- `/login` and `/register` keep their card layout and send the browser to `/api/auth/login` (with `intent=signup` on register and the current `lang`). `/forgot-password` sends the user to Universal Login, where "Forgot password" is available.
- An auth service loads `/api/auth/me` once and exposes the user as a signal. A functional guard protects the account's own area (`/events`, `/venues`, `/account`) and the portal groups; on `401` it navigates the browser to `/api/auth/login?returnUrl=…`.
- The header account menu shows the real name and signs out through the logout form.
- `/events` and `/venues` show the memberships from `GET /api/events` and `GET /api/venues` as tables; the side navigation shows Events, Venues and Administration (`canAccessAdmin`) only when the account has them. A new account lands on `/account` with an empty state explaining invitations.
- **Prototype boundary.** Opening a real event or venue loads its name from `GET /api/events/{id}` or `GET /api/venues/{id}` (a `404` shows the not-found page). Portal pages without an API yet show an empty state, not the demo data; the demo data stays reachable only under the `demo` ID. "Create event" stays hidden until event creation exists.

## Implementation order

1. **Configure Auth0.** Separate development and production tenants or applications, each with its own callback and logout allowlists. Register each callback on the browser-facing origin, including the proxied Angular origin in development (`http://localhost:4200/api/auth/callback`). Enable Universal Login, the database connection with signup and verified email, and the Google connection with our own Google OAuth client. Enable Serbian and English in tenant languages. Keep Brute-Force Protection and Suspicious IP Throttling in blocking mode. Configure a production email provider (Brevo or Resend; Auth0's built-in provider is not for production) and verify confirmation and reset delivery. Store development credentials in the Git-ignored API `appsettings.json` and production credentials in deployment secrets.
2. **Local development.** Add a `docker-compose.yml` with PostgreSQL for development. The operator owns migration creation, review and application. The application leaves schema changes to that manual workflow.
3. **Build the foundation, sessions and persistence.** Restructure into the three projects. Add `Result` / `AppError`, problem details with `code` and `traceId`, the exception handler and request localization. Add EF Core/PostgreSQL models and mappings, configure Auth0 OIDC and the session cookie (architecture items 3–6), and implement account provisioning, `me` and logout. Use `Secure` cookies in production and persist ASP.NET Core Data Protection keys in a Docker volume. Use HTTPS and configure forwarded headers only from the trusted reverse proxy.
4. **Enforce access and connect Angular.** Add membership checks and the small read API, then the Angular changes above. Keep existing portal placeholders for work outside this delivery.
5. **Grant the first admin.** The operator signs in in each environment, gets the local account ID from `/api/auth/me`, and assigns the `Admin` role to that ID in that environment’s database.
6. **Update documentation.** Business plan (Serbian): 16.2 (authentication: Auth0 instead of ASP.NET Core Identity), 16.4 (three projects in `event-platform-api/`), 18.2 (login brute-force protection and rate limiting handled by Auth0; our own rate limiting stays for staff PIN, guest lookup and invitation acceptance), and align the venue roles in 16.7.1 with 5.2. `event-platform-web/docs/ARCHITECTURE.md`: sign-in flow, auth service, guards and the prototype boundary. `README.md`: PostgreSQL and local Auth0 settings.

## Acceptance checks

- A new user signs up with email and password, verifies email, signs in and lands on `/account` with the invitation empty state. An unverified account gets no app session. A Google sign-in creates a separate local user and works without email verification. Repeat login with the same OIDC identity reuses the same local record. Password recovery works through Auth0.
- On `http://localhost:4200` the session cookie is present on the first request after the callback (no sign-in loop). The Auth0 page opens in the app's current language; check whether Auth0's Serbian (`sr`) is Latin or Cyrillic script and record the result before launch.
- Refresh keeps the session. Logout clears both sessions and returns home. A missing or invalid antiforgery token is rejected. An external return URL is never used. Anonymous API requests return `401` with `code` and `traceId`, never a redirect.
- With two synthetic events and venues, a user can access only their assigned resources; another event's ID returns `404`. A user with event and venue memberships sees each role in its correct scope. Revocation takes effect on the next protected request. Check the owner/editor/viewer permission mapping before introducing write endpoints.
- A signed-in active admin sees `canAccessAdmin: true` and receives `204` from `/api/admin/access`. A standard account sees `false` and receives `403`. A disabled admin receives `403`.
- Run both builds, existing web tests and a browser smoke test on the development tenant. Run the real email and admin access checks on the production configuration before launch.
- **No new automated tests in this delivery**, neither in the API nor in the web app: no test projects, no `*.spec.ts`. Verify the checks above manually (browser and direct API calls). Keep the existing web test passing. Automated tests come later, starting with integration tests for event and venue isolation before the first write endpoints.

## References

- [Auth0 ASP.NET Core server-side authentication](https://auth0.com/blog/backend-for-frontend-pattern-with-auth0-and-dotnet/)
- [Auth0 email verification](https://support.auth0.com/center/s/article/implement-email-verification-to-prevent-access-with-unverified-emails-in-auth0) and [production email provider](https://support.auth0.com/center/s/article/Emails-to-Gmail-from-Auth0-never-arrive)
- [Auth0 Universal Login internationalization](https://auth0.com/docs/customize/internationalization-and-localization/universal-login-internationalization)
- [ASP.NET Core resource authorization](https://learn.microsoft.com/en-us/aspnet/core/mvc/security/authorization/resource-based?view=aspnetcore-10.0) and [antiforgery](https://learn.microsoft.com/en-us/aspnet/core/security/anti-request-forgery?view=aspnetcore-10.0)
- [Angular HttpClient XSRF protection](https://angular.dev/best-practices/security#httpclient-xsrf-csrf-security)
