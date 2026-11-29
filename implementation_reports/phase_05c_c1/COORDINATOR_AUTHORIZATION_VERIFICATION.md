# Phase 05C-C1 — Coordinator Authorization Verification (F-05C-001)

- **File**: `D:\Lakshya\lakshya-admin\server\src\middleware\editionContext.js`
- **Correction**:
  1. Extracted `assertCoordinatorEditionAccess(user, edition)` and invoked it after **both** explicit (`x-edition-id` / `?editionId=`) resolution and implicit active-edition fallback (`EDITION_ISOLATION_ENABLED=true`).
  2. Invalid or expired `Authorization: Bearer` tokens on public-capable routes (`GET /api/events`) now return `401` rather than falling back to anonymous access.
- **Test Evidence (`phase05cEditions.test.js`)**:
  - Coordinator assigned only to `edB` receives `403` on `GET /api/registrations` when `EDITION_ISOLATION_ENABLED=true` falls back to active `edA`.
  - Invalid Bearer token on `GET /api/events` returns `401`.
  - Coordinator receives `403` on explicit `GET /api/events?editionId=<edB>`.

