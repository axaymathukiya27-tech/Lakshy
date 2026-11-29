# Phase 05C-Final — Findings Resolution Matrix

**Date:** 2026-11-28  
**Reviewer:** Independent focused verification

| Finding | R1 Severity | C1 Claimed | Independent Verification | Status | Evidence (Source / Prior / New Execution) | Residual / Required Action |
|---|---:|---|---|---|---|---|
| F-05C-001 | P2 | Resolved | `assertCoordinatorEditionAccess` extracted and applied on all resolved edition paths, including isolation-enabled active fallback; invalid/expired Bearer returns 401; inactive/deactivated user returns 401. | **Resolved (minor observation)** | Source: `server/src/middleware/editionContext.js`. Prior: C1 report. New: `npm test` 17/17, F-05C-001..004 case passes (fallback 403, invalid token 401). | P3 observation: edition access does not imply access to every same-edition event outside assignment; endpoint-level event scoping still required where applicable. |
| F-05C-002 | P1 | Resolved | Routes have `resolveEditionContext`; controllers assert record-in-edition before mutations. Cross-edition delete/cancel/refund rejected with DB unchanged in tests. **But** registration create drops editionId in service and persists unattributed registration; mutation DB conditions are ID-only (TOCTOU/hardening gap). | **Unresolved / Partially Resolved** | Source: registration/order/team routes+controllers+services. Prior: C1 report. New: `npm test` F-05C-002 assertions pass; targeted isolated reg-create check returned `201` with `regEditionId:null` (`phase_05c_final/evidence/reg_create_attribution_check.txt`). | **P1 Blocking.** Fix `registrationService.register` to persist editionId on Registration/Team/Ticket/Payment and enforce event/edition consistency. Add DB-level edition conditions where possible. Add regression tests for all named mutations including create/resend/attendance/retry/force-fulfill/remove-member and DB-unchanged assertions. |
| F-05C-003 | P2 | Resolved | Reconciliation controller passes editionId; service scopes all three aggregations by `editionScope`. | **Resolved** | Source: `orderController.getReconciliation`, `orderService.getReconciliationReport`. New: F-05C-001..004 test reconciliation scoped to edA only. | P3: no explicit totals/count summary fields; arrays/limit only. |
| F-05C-004 | P2 | Resolved | Analytics/event-insights/event-summary routes use `resolveEditionContext`; controllers pass editionId; services/metrics scope queries and prevent eventId override. | **Resolved** | Source: analytics/eventInsights/eventSummary routes/controllers/services, `eventRegistrationMetricsService.js`. New: F-05C-001..004 test passes scoped analytics/summary/insights assertions. | P2 scope note: payments/tickets/attendance/export/audit/mail/hackathon/referrals/certificates/users/alumni remain platform-wide/deferred; UI must not imply edition isolation. |
| F-05C-005 | P2 | Resolved | Missing target requires `allowCreateTarget`; target created DRAFT/non-active; `initialStatus: ACTIVE` rejected; safe migration target checks ALLOW flag, rejects srv/prod URI, requires test-db marker or ISOLATED_MIGRATION_TOKEN. | **Partially Resolved** | Source: `editionMigrationService.js`. New: migration test passes; targeted check shows `ISOLATED_MIGRATION_TOKEN='isolated-ephemeral-ok'` bypasses marker check (`phase_05c_final/evidence/targeted_checks.txt`). | **P2.** Strengthen guard so env var alone cannot bypass isolated ephemeral DB marker requirement; require hard-to-forge runtime proof bound to actual ephemeral DB instance, or remove env-token bypass. Add explicit tests for dev-looking DB name and env-var-only bypass attempts. |

## Additional Findings

| ID | Severity | Status | Finding | Evidence | Required Action |
|---|---:|---|---|---|---|
| F-05C-FINAL-01 | P1 | Open | Registration create in edition context persists `editionId:null` and related records without edition attribution. | New targeted execution: `POST /api/registrations` with valid `x-edition-id` returned 201, DB record `editionId:null`. | Treat as blocking data-integrity fix; add service acceptance of editionId, persist on all created records, and regression test. |
| F-05C-FINAL-02 | P2 | Open | Mutation services perform ID-only DB updates/deletes after controller pre-check; no edition-atomic DB condition. | Source inspection of registration/order/team services. | Harden service DB conditions with editionId where context is available; document acceptable TOCTOU if not feasible. |
| F-05C-FINAL-03 | P2 | Open | C1 test suite increased by only one broad test (`F-05C-001..004`) and does not cover all prompt-enumerated cases: reg create attribution, resend, attendance, retry/force fulfill, remove member, reconcile orphan/missing-success/totals, analytics date/filter/export coverage, migration repeated execution/rollback conflict/ACTIVE-existing-target unchanged. | Source inspection `server/src/tests/phase05cEditions.test.js` (536 lines, 5 tests). | Add targeted deterministic tests per finding; keep isolated Mongo and natural termination. |
| F-05C-FINAL-04 | P3 | Open | Lifecycle zero-active window on crash between handover close and activate remains possible (sequential writes). Concurrent activation is protected. | Source: `editionService.transitionEditionLifecycle`; targeted concurrent check 200/409 activeCount 1. | Document/mitigate operationally; consider transaction/compensation if Mongo deployment supports it. |

## Counts
- **R1 findings fully resolved:** F-05C-001, F-05C-003, F-05C-004
- **R1 findings partially resolved:** F-05C-005
- **R1 findings unresolved/blocking:** F-05C-002
- **New blocking P1 findings:** F-05C-FINAL-01 (closely related to F-05C-002)
- **Open P2 findings:** F-05C-FINAL-02, F-05C-FINAL-03, plus F-05C-005 residual
- **Remaining blocking P1 count:** 2 (F-05C-002, F-05C-FINAL-01; can be treated as one root cause area but both must be closed)
- **Remaining P0:** 0 identified
