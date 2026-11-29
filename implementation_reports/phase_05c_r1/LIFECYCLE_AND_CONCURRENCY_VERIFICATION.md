# Phase 05C-R1 — Lifecycle & Concurrency Verification

**Date:** 2026-11-28  
**Method:** Source review of `editionConfig.js`, `editionService.js`, `editionReadinessService.js`, `editionController.js`, `FestivalEdition.js`, `phase05cEditions.test.js`; no live DB mutation.

## Lifecycle Contract

| Check | Expected | Observed | Status |
|---|---|---|---|
| Allowed transitions | `DRAFT->READY`, `READY->DRAFT,ACTIVE`, `ACTIVE->CLOSED`, `CLOSED->ARCHIVED` | Implemented in `editionConfig.allowedTransitions`; service rejects invalid transitions with 400 | **PASS** |
| Create state | New editions always DRAFT, non-active | `createEdition` forces `status:'DRAFT'`, `isActiveOperational:false` | **PASS** |
| Generic PATCH protection | Cannot mutate status/isActiveOperational/protected ownership fields | `updateEdition` rejects `status`, `isActiveOperational`, `sourceEditionId`, `cloneIdempotencyKey` with 400 | **PASS** |
| Archived immutability | Archived editions reject config edits | `protectedMutationStatuses` includes ARCHIVED; update returns 403 | **PASS** |
| Readiness gate | READY/ACTIVE require readiness with no blockers | `evaluateEditionReadiness` called; `canActivate` requires `blockersCount===0`; failure returns 422 and persists snapshot | **PASS** |
| Single active operational edition | Only one ACTIVE operational at DB level | Partial unique index `{isActiveOperational:1}` with `partialFilterExpression:{isActiveOperational:true}`; activation catches `E11000` -> 409 | **PASS** |
| Explicit handover | Activating while another ACTIVE exists requires confirmation | Service returns 409 unless `handoverPolicy==='close_existing'`; then closes old ACTIVE via conditional `findOneAndUpdate` before activating target | **PASS** |
| Concurrent activation guard | Stale/concurrent READY->ACTIVE blocked | Activation uses `findOneAndUpdate({ _id, status:'READY', isActiveOperational:false }, ...)`; missing result returns 409; E11000 returns 409 | **PASS** |
| Config versioning | Material config changes invalidate readiness snapshot | `updateEdition` increments `configVersion`, resets readiness snapshot; readiness stores evaluated configVersion | **PASS** |
| Cache invalidation | Edition changes invalidate command centre cache | `clearCommandCentreCache()` called on update and lifecycle transitions | **PASS** |
| Audit logging | Lifecycle/config/clone/create audited | `recordEditionAudit` writes AuditLog with editionId; clone writes `EDITION_CLONED`; activation logs `publicSyncSupported` detail | **PASS** |

## Readiness Evaluation

Readiness checks observed in `editionReadinessService.js`:
- `identity.metadata` (blocker)
- `dates.festival_window` (blocker)
- `dates.registration_window` (blocker when configured; N/A otherwise)
- `timezone.valid` (blocker, IANA validation via `Intl.DateTimeFormat`)
- `venue.configured` (warning)
- `events.configured` (blocker; counts operational + staged events)
- `events.pricing_reviewed` (warning; paid staged unreviewed or invalid paid operational fees)
- `coordinators.assigned` (warning/N/A based on open events)
- `public.compatibility` (info/unsupported when `publicSyncSupported=false`)

**Assessment:** Readiness model is appropriately conservative for admin operational activation and explicitly communicates public sync unsupported. No blocker bypass observed in service code.

## Concurrency / Race Observations

| Scenario | Code Behavior | Assessment |
|---|---|---|
| Two activations race | Partial unique index on `isActiveOperational`; second write can hit 11000; service catches and returns 409 | **PASS** |
| Target leaves READY during activation | Conditional update requires `status:'READY', isActiveOperational:false` | **PASS** |
| Handover closes old ACTIVE | Conditional update on old ACTIVE; audit recorded only if closedOld returned | **PASS with minor observation** |
| Stale clone preview | `previewHash` compared server-side; mismatch 409 | **PASS** |
| Duplicate clone request | `cloneIdempotencyKey` sparse unique index; pre-check and 11000 dedupe path | **PASS** |

## Gaps / Observations
1. **Non-transactional handover sequence (Observation, P3).** Activation closes previous ACTIVE and then activates target in separate writes. If process crashes between steps, system may briefly have no ACTIVE edition; partial unique index prevents two ACTIVE editions, but zero-ACTIVE window is possible. Acceptable for isolated admin workflow but should be documented for production hardening.
2. **Readiness endpoint mutates snapshot on GET-like evaluation route (`GET /:id/readiness` calls evaluate and saves).** Functionally useful, but semantically a write; acceptable if intended.
3. **No explicit pessimistic lock/transaction around full lifecycle transition.** Current guards are reasonable for Mongo single-document constraints; multi-document handover remains best-effort.

## Test Evidence (Source-Reported / Static)
- `phase05cEditions.test.js` includes lifecycle creation/duplicate slug/readiness blockers/transition/handover/archived immutability case; also isolation, clone, migration. Reported result in Phase 05C: 4/4 for this suite, 16/16 overall.
- This review did not re-run tests (read-only acceptance review; no runtime execution requested beyond static verification).
