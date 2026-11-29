# Phase 05C-C2 — Remaining Operational Endpoint Coverage

| Surface | Classification | Notes |
| :--- | :--- | :--- |
| `/api/editions/*`, `/api/dashboard/command-centre`, `/api/events/*`, `/api/registrations/*`, `/api/orders/*`, `/api/teams/*`, `/api/analytics/*`, `/api/admin/event-insights`, `/api/admin/event-summary` | **Edition-Scoped & Ownership-Constrained** | Enforced via `resolveEditionContext` + `assertRecordInEdition` + DB-level `editionId` query/mutation conditions |
| `/api/tickets/*`, `/api/attendance/*`, `/api/certificates/*`, `/api/referrals/*`, `/api/hackathon/*`, `/api/export/*`, `/api/payments/*`, `/api/mail/*`, `/api/audit-logs/*`, `/api/users/*`, `/api/alumni/*` | **Legitimately Platform-Wide / Deferred Compatibility** | Preserved under `EDITION_ISOLATION_ENABLED=false` compatibility mode; not claimed as edition-isolated in UI |

