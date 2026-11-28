# Event Platform

Run all commands from the repository root, each in its own terminal.

## API

```bash
dotnet run --project event-platform-api/EventPlatform
```

With watch (rebuilds and restarts on code changes):

```bash
dotnet watch --project event-platform-api/EventPlatform
```

The API runs at http://localhost:5249.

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
