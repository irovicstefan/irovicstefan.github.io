# AGENTS.md

These rules supplement the root `AGENTS.md` and product plan.

- Dependencies go from `Api` to `Application` and `Infrastructure`, and from `Infrastructure` to `Application`. Keep modules in folders within those projects.
- `Api` handles HTTP and authentication. `Application` owns entities, business rules, results, and persistence interfaces. `Infrastructure` owns EF mappings and queries.
- Keep one public type per file, with the file named after the type.
- Keep controllers thin. Pass requests to Application services and map `Result<T>` through `ApiProblems`. Keep EF, `DbContext`, and claim parsing out of controllers.
- Register services in their own layer through `AddApplication` and `AddInfrastructure`. Keep Infrastructure implementations internal, with the public DbContext available to EF tooling.
- Use one read permission definition per resource in `Application`. Scope list and detail queries by active membership, require an active account in policies, and return `404` for inaccessible resources. Add write permissions with their operations.
- Keep error codes stable and use `ProblemMessages*.resx` for localized API text. Include `code` and `traceId` in problem details.
- Use PostgreSQL snake_case names, string enum storage, and UTC timestamps. Use `TimeProvider` for application timestamps.
- Set every value in code (`required CreatedAtUtc` from `TimeProvider`, flags, states); the schema has no column defaults that could disagree with the rules in code.
- Team rules live once in `TeamService<TRole>` (invite, revoke, role change, removal, the last-owner and own-role rules); the event and venue teams only supply their store, limits and errors.
- The user generates, reviews, and applies EF migrations. Build models and mappings without running migration commands or applying schema changes at startup.
- Store development credentials in the ignored API `appsettings.json` and production credentials in environment variables. Keep the local JSON out of build and publish output.
- Add automated tests only when the owner asks.
