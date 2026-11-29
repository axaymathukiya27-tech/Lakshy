# Phase 05C — Edition Context & Authorization Contract

- **Middleware**: `resolveEditionContext` (`server/src/middleware/editionContext.js`).
- **Transport & Precedence**: Accepts `x-edition-id` header or `?editionId=` query parameter. Conflicting values in header and query return `400`. Invalid ObjectId returns `400`; unknown edition returns `404`.
- **Compatibility Mode**: Controlled by `EDITION_ISOLATION_ENABLED` (`server/src/config/editionConfig.js`, default `false`). When no edition ID is supplied and compatibility mode is active, legacy single-edition behavior is preserved; when an edition ID is supplied (or `EDITION_ISOLATION_ENABLED=true`), strict DB-level `editionId` scoping is enforced.
- **Role Policy**:
  - `superadmin`: full edition creation, configuration, lifecycle transitions, cloning, and migration discovery/dry-run.
  - `admin`: read editions, switch context, operate within existing admin permissions.
  - `coordinator`: restricted strictly to editions containing their `assignedEvents` (`403` on unassigned editions, `403` on edition mutations).

