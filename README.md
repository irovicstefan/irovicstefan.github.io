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

The API runs at http://localhost:5249. Use http://localhost:4200 in the browser for the same-origin Auth0 callback and API proxy.

### PostgreSQL and the first migration

Create the local settings file described below, then start PostgreSQL with `docker compose up -d db`. The development container binds PostgreSQL to loopback on port `54329`.

Create and review the initial migration manually. Once the migration is in the repository, skip `migrations add` on subsequent checkouts.

```bash
dotnet ef migrations add InitialAuth \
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

### Synthetic development data

After applying the migration, sign in once with each of two separate test accounts. Use their local `id` values from `/api/auth/me`. Run the seed against the local Compose database:

```bash
docker compose exec -T db psql -U event_platform -d event_platform \
  -v owner_user_id='<first-user-id>' -v coordinator_user_id='<second-user-id>' \
  < event-platform-api/dev/seed-dev.sql
```

The first account sees two demo events. The second sees one venue. A second demo venue is available for checking denied access. The seed uses local IDs because different sign-in methods can create different accounts with the same email. Rerunning it preserves existing rows and memberships.

### Local API settings

Create or fill in `event-platform-api/EventPlatform.Api/appsettings.json`:

```json
{
  "PublicOrigin": "http://localhost:4200",
  "ConnectionStrings": {
    "Default": "Host=localhost;Port=54329;Database=event_platform;Username=event_platform;Password=event-platform-local"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  },
  "Auth0": {
    "Domain": "<tenant>.auth0.com",
    "ClientId": "<client-id>",
    "ClientSecret": "<client-secret>"
  }
}
```

Team sizes and invitation volume have built-in defaults (10 seats per event, 10 per venue, 20 invitations per account in 24 hours, plan 19.1). Override them with a `TeamLimits` section (`EventMembers`, `VenueMembers`, `InvitationsPerAccountPerDay`) or environment variables such as `TeamLimits__EventMembers`.

Halls have defaults as well (10 halls per venue, 150 tables and landmarks per scheme); override them with a `HallLimits` section (`HallsPerVenue`, `ItemsPerHall`).

Git and publish output exclude this file. ASP.NET Core environment variables override its values. Restart the API after changing startup settings.

In Development the API can start with incomplete Auth0 settings and logs a sign-in availability warning. Production requires Auth0 settings and a valid HTTPS `PublicOrigin` at startup.

Set **Allowed Callback URLs** to `http://localhost:4200/api/auth/callback` and **Allowed Logout URLs** to `http://localhost:4200/`. Enable the Auth0 database connection, the `google-oauth2` connection with your Google OAuth credentials, and Serbian and English. Configure email verification, reset delivery and blocking for brute force and suspicious IPs on the tenant. Keep the client secret out of tracked settings.

For deployment, use environment variables. Set `PublicOrigin` to the HTTPS app origin, `ConnectionStrings__Default` to the database connection string, and `Auth0__Domain`, `Auth0__ClientId`, and `Auth0__ClientSecret` to the production Auth0 settings. Set `DataProtection__KeyPath` to a mounted persistent directory.

To grant the first platform admin role in an environment, first sign in there and get the local account ID from `/api/auth/me`. Set `users.platform_role` to `Admin` for that ID in that environment's database. Active accounts with this role can open `/admin`.

To onboard a venue, have its first owner sign in once to create their local account. Under **Admin → Users**, search for the account by name or email. Under **Admin → Venues**, enter the venue name and city and select the active account. On their next sign-in the owner lands in the venue portal; the venue is also listed in the workspace menu in the header.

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
