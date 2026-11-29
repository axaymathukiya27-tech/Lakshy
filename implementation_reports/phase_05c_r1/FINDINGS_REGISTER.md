# Phase 05C-R1 — Findings Register

**Date:** 2026-11-28  
**Reviewer:** Independent read-only acceptance review  
**Scope:** Phase 05C implementation + authorized admin port 5100 migration

## Severity Scale
- **P1 / Blocker:** Critical security/data-integrity/functional failure; must be fixed before acceptance.
- **P2 / Major:** Significant gap or high-risk behavior; acceptance-blocking unless explicitly deferred with compensating controls.
- **P3 / Minor:** Low-risk observation, hardening, or documentation gap.

## Findings

| ID | Severity | Status | Area | Finding | Evidence | Required Action |
|---|---|---|---|---|---|---|
| F-05C-001 | P2 | Open | Edition context RBAC | `resolveEditionContext` checks coordinator assignment only when `requestedId` is supplied. When `EDITION_ISOLATION_ENABLED=true` and no edition ID is provided, middleware falls back to active operational edition without verifying coordinator assignment. | `server/src/middleware/editionContext.js` lines 42-69 | Add coordinator assignment/permission check for fallback active-edition resolution (and any implicit edition resolution path). Add regression test for coordinator + isolation-enabled + no requestedId. |
| F-05C-002 | P1 | Open | Cross-edition mutation isolation | Registration/order/team mutation endpoints lack `resolveEditionContext` and controllers/services do not assert record belongs to selected edition. A privileged user can mutate records by ID outside the selected edition context. | `routes/registrations.js`, `routes/orders.js`, `routes/teams.js`; controllers `registrationController.js`, `orderController.js`, `teamController.js`; services lack edition assertions for cancel/delete/resend/markAttendance/retry/forceFulfill/refund/removeMember/cancelTeam | Add `resolveEditionContext` (or equivalent record-edition check) to all mutating routes; assert target record edition before mutation; return 404/403 consistently; add cross-edition mutation regression tests. |
| F-05C-003 | P2 | Open | Financial/report isolation | `GET /api/orders/reconcile/report` uses `resolveEditionContext` at route level but `orderController.getReconciliation` does not pass `editionId`/edition context to `orderService.getReconciliationReport`; service only takes `limit`. | `routes/orders.js` line 11; `controllers/orderController.js` lines 43-46; `services/orderService.js` `getReconciliationReport` signature | Pass edition context/editionId into reconciliation report and scope queries accordingly; add regression test proving no cross-edition leakage. |
| F-05C-004 | P2 | Open | Analytics isolation | Legacy analytics surfaces (`/api/analytics/*`, `/api/admin/event-insights`, `/api/admin/event-summary`) are not edition-scoped, while Command Centre is. This can expose cross-edition aggregate data when an edition is selected. | `routes/analytics.js`, `routes/eventInsights.js`, `routes/eventSummary.js`; no `resolveEditionContext`; `eventRegistrationMetricsService` has no edition filter | Either scope these endpoints by edition context, clearly mark them as platform-wide with explicit UI labeling/guards, or block them in strict edition-isolation mode. Add tests/docs accordingly. |
| F-05C-005 | P2 | Open | Migration safety | `runLegacyMigration` apply mode auto-creates missing target edition as `ACTIVE`/`isActiveOperational=true` by default (`manifest.initialStatus || 'ACTIVE'`). High-impact activation can occur implicitly during isolated apply. | `server/src/services/editionMigrationService.js` lines 203-213 | Require explicit `initialStatus` (or default to DRAFT/non-active) and explicit operator confirmation for ACTIVE creation; document in runbook; add test. |
| F-05C-006 | P3 | Open | Lifecycle hardening | Handover closes old ACTIVE edition and activates new edition in separate writes; partial unique index prevents dual-active, but a crash between writes can leave zero ACTIVE editions. | `editionService.transitionEditionLifecycle` lines 294-370 | Document operational caveat; consider transaction/compensation strategy for production hardening. |
| F-05C-007 | P3 | Open | Observability/contract clarity | No HTTP endpoints for migration apply/rollback despite service capability; some platform-wide routes (payments/tickets/export/attendance/audit logs) remain unscoped but may be interpreted as edition-aware in UI. | `routes/editions.js`, route inventory | Explicitly document service-only migration apply/rollback and platform-wide endpoint boundaries in admin UI/docs/contracts. |

## Positive Confirmations
- Admin port 5100 migration verified statically across env/server/proxy/email fallback; no stale 5000 refs found.
- `FestivalEdition` has partial unique active index and clone idempotency index.
- Lifecycle blocks invalid transitions, archived mutation, and generic status/isActiveOperational patching.
- Cloning uses server preview hash, idempotency, staged events isolation, and denylist.
- Command Centre cache key includes edition ID and is cleared on edition changes.
- Payment inconsistency alert ID uses authoritative `Order._id`.
- Public repo not modified; `publicSyncSupported=false` clearly disclosed.

## Blocking Summary
- **Blocking findings:** F-05C-001? P2; F-05C-002 P1; F-05C-003 P2; F-05C-004 P2; F-05C-005 P2. Primary blocker is F-05C-002.
- **Verdict impact:** Phase 05C cannot be technically accepted until cross-edition mutation isolation is enforced and related isolation gaps are resolved or explicitly risk-accepted with controls.
