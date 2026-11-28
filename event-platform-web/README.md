# Event Platform – Web

Angular app for the Event Platform portals (platform admin, venue, event organizer) and, later, the public guest page.

## Run

```bash
npm install
npm start                    # http://localhost:4200, proxies /api to the API on http://localhost:5249
```

Start the API as described in the repository [README](../README.md).

## Build and test

```bash
npm run build                # production build into dist/
npm test -- --watch=false    # unit tests (Vitest)
```

## Documentation

- [AGENTS.md](AGENTS.md) – conventions and rules for all changes
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) – structure, routing, data access, i18n
- [docs/UI_ARCHITECTURE.md](docs/UI_ARCHITECTURE.md) – visual system, components, accessibility
- `/design-system` in the running app – living reference of the shared UI
