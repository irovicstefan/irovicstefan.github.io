# Event Platform

Run commands from the repository root. Use separate terminals for the API and web dev servers.

## API

```bash
dotnet run --project event-platform-api/EventPlatform.Api
```

With watch (rebuilds and restarts on code changes):

```bash
dotnet watch --project event-platform-api/EventPlatform.Api
```

The API runs at http://localhost:5249. Use http://localhost:4200 in the browser: the web dev server proxies `/api`, so the session cookie and the links in sign-in emails share one origin.

### PostgreSQL and the first migration

Create the local settings file described below, then start PostgreSQL and Mailpit with `docker compose up -d db mail`. The containers bind to loopback: PostgreSQL on port `5432`, Mailpit SMTP on `1025` and its inbox on http://localhost:8025.

Create and review the initial migration manually. Once the migration is in the repository, skip `migrations add` on subsequent checkouts.

```bash
dotnet ef migrations add Initial \
  --project event-platform-api/EventPlatform.Infrastructure \
  --startup-project event-platform-api/EventPlatform.Api \
  --context EventPlatformDbContext --output-dir Persistence/Migrations \
  -- --environment Development

dotnet ef database update \
  --project event-platform-api/EventPlatform.Infrastructure \
  --startup-project event-platform-api/EventPlatform.Api \
  --context EventPlatformDbContext -- --environment Development
```

Use EF CLI 10 and keep the migration and snapshot under `EventPlatform.Infrastructure/Persistence/Migrations`. Schema changes are applied explicitly by the operator.

### Signing in

There are no passwords (plan 16.8). Open http://localhost:4200, choose **Sign in**, enter an email address and type the six-digit code from the email, or open the link in it. In development every email lands in Mailpit at http://localhost:8025, so any address works. The first sign-in creates the account and asks for a name. The address in `Auth:BootstrapAdminEmail` becomes the platform admin when it signs in while there is no active admin.

Invitations into a venue team, the handover of an event to its organizer and collaborator invitations are emailed too (plan 16.9), in the sender's language, and land in Mailpit as well. An invitation works only for the account with the invited address, so sign in with that address to accept it.

### Synthetic development data

After applying the migration, sign in once with each of two separate test addresses. Use their local `id` values from `/api/auth/me`. Run the seed against the local Compose database:

```bash
docker compose exec -T db psql -U event_platform -d event_platform \
  -v owner_user_id='<first-user-id>' -v coordinator_user_id='<second-user-id>' \
  < event-platform-api/dev/seed-dev.sql
```

The first account sees two demo events. The second sees one venue. A second demo venue is available for checking denied access. The seed uses the local account IDs. Rerunning it preserves existing rows and memberships.

### Local API settings

Create or fill in `event-platform-api/EventPlatform.Api/appsettings.json`:

```json
{
  "PublicOrigin": "http://localhost:4200",
  "ConnectionStrings": {
    "Default": "Host=localhost;Port=5432;Database=event_platform;Username=event_platform;Password=event-platform-local"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  },
  "Auth": {
    "BootstrapAdminEmail": "you@example.com"
  }
}
```

Team sizes and invitation volume have built-in defaults (10 seats per event, 10 per venue, 20 invitations per account in 24 hours, plan 19.1). Override them with a `TeamLimits` section (`EventMembers`, `VenueMembers`, `InvitationsPerAccountPerDay`) or environment variables such as `TeamLimits__EventMembers`. Opening and accepting invitation links is limited to 100 requests per hour per IP address.

Halls have defaults as well (10 halls per venue, 150 tables and landmarks per scheme, which also limits an event's copy of each of its halls); override them with a `HallLimits` section (`HallsPerVenue`, `ItemsPerHall`).

The guest list of an event holds at most 1,000 guests by default; override it with a `GuestLimits` section (`GuestsPerEvent`).

Git and publish output exclude this file. ASP.NET Core environment variables override its values. Restart the API after changing startup settings.

In Development nothing else is needed: the code key is generated at startup (codes sent before a restart stop working), emails go to Mailpit and the Turnstile bot check is off.

Sign-in limits have the defaults of plan 16.8 (codes valid 10 minutes, 5 attempts per code, a lock for an hour after 10 wrong codes per address in 24 hours, a new code after 60 seconds, at most 3 codes in 15 minutes and 10 per day, sessions 30 days from the last use and at most 90 days from the sign-in). Override them in the `Auth` section (`CodeLifetime`, `MaxAttemptsPerCode`, `MaxFailedCodesPerAddress`, `AddressLockDuration`, `ResendDelay`, `MaxCodesPer15Minutes`, `MaxCodesPerDay`, `SessionIdleTimeout`, `SessionAbsoluteTimeout`). The API also limits sign-in requests per IP address (a sliding hour).

For deployment, use environment variables. Outside Development the API refuses to start without a valid `PublicOrigin`, the code key, the email server and the Turnstile keys:

- `PublicOrigin`: the HTTPS app origin; links in sign-in emails point there.
- `ConnectionStrings__Default`: the database connection string.
- `Auth__CodeSecret`: at least 32 random characters, e.g. from `openssl rand -base64 48`; keep it stable, it keys the code hashes.
- `Auth__BootstrapAdminEmail`: the first platform admin of the new environment.
- `Email__Host`, `Email__Port`, `Email__Security` (`StartTls` or `SslOnConnect`), `Email__UserName`, `Email__Password` and `Email__From` (e.g. `Event Platform <no-reply@your-domain>`): the transactional email provider's SMTP server. Set up SPF, DKIM and DMARC for the sending domain so codes do not land in spam.
- `Turnstile__SiteKey` and `Turnstile__SecretKey`: the Cloudflare Turnstile widget of the domain. A token counts only when it was solved on the host of `PublicOrigin` for the sign-in form (Turnstile `hostname` and `action`).
- `DataProtection__KeyPath`: a mounted persistent directory, so sessions survive restarts.

Further platform admins are assigned under **Admin → Users** by an admin.

To onboard a venue, open **Admin → Venues** and enter the venue name, the city and the owner's email address. If an account has that address, it becomes the owner at once and gets a notice by email; otherwise the address gets an owner invitation, and the venue has no owner until it is accepted. On their next sign-in the owner lands on the venue's events; the venue is also listed in the workspace menu in the header. More members are added the same way on the venue page.

For forwarded HTTPS and client IP information, set `ReverseProxy__KnownProxies__0` to Caddy's trusted IP address or `ReverseProxy__KnownNetworks__0` to the CIDR of a dedicated Docker network shared by Caddy and the API (for example, `172.18.0.0/16`). Use the subnet configured for that network and limit membership to trusted containers.

## Web

First time (or after `package.json` changes):

```bash
npm --prefix event-platform-web install
```

Start:

```bash
npm --prefix event-platform-web start
```

The web app runs at http://localhost:4200. `start` already watches files and reloads the browser on changes.

Build with watch (writes to `event-platform-web/dist`):

```bash
npm --prefix event-platform-web run watch
```
