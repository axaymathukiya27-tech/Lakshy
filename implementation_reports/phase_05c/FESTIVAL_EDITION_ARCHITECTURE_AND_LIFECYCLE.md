# Phase 05C — Festival Edition Architecture & Lifecycle

- **Model**: `FestivalEdition` (`server/src/models/FestivalEdition.js`, collection `festival_editions`).
- **Active Authority**: Single `isActiveOperational: true` boolean enforced at the database level via partial unique index `{ isActiveOperational: 1 }, { unique: true, partialFilterExpression: { isActiveOperational: true } }`.
- **Lifecycle States**: `DRAFT` → `READY` → `ACTIVE` → `CLOSED` → `ARCHIVED` (plus `READY` → `DRAFT`).
- **Concurrency & Handover**: Activation (`POST /api/editions/:id/lifecycle` with `targetStatus: 'ACTIVE'`) revalidates readiness against `configVersion`, requires explicit `handoverPolicy: 'close_existing'` if another edition is `ACTIVE` (`409` otherwise), atomically transitions states, catches `E11000` as `409`, clears Command Centre cache, and logs to `AuditLog`.
- **Immutability**: `ARCHIVED` editions reject configuration edits (`403`); generic `PATCH /api/editions/:id` rejects direct `status` or `isActiveOperational` mutations (`400`).

