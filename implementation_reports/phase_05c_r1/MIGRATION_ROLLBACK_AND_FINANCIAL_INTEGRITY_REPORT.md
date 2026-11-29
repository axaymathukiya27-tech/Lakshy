# Phase 05C-R1 — Migration, Rollback & Financial Integrity Report

**Date:** 2026-11-28  
**Method:** Source review of `editionMigrationService.js`, `MigrationJournal.js`, `Order.js`, `Transaction.js`, `orderService.js`, `commandCentreService.js`, Phase 05C migration/financial reports, and migration tests. No live migration executed.

## Migration Safety Controls

| Control | Observed | Status |
|---|---|---|
| Discovery/read-only inventory | `discoverLegacyData()` counts collections, unattributed records, orphan registrations, and financial snapshot (`SUCCESS` tx total/count, refunded orders total/count) | **PASS** |
| Dry-run default/no mutation | `runLegacyMigration` defaults to `dry_run`; returns plan, ambiguous/orphaned records, discovery before; no DB writes in dry-run | **PASS** |
| Apply guard | `assertSafeMigrationTarget()` requires `ALLOW_ISOLATED_MIGRATION=true` and rejects URI containing `mongodb+srv://` or `prod` (case-insensitive) | **PASS with observation** |
| Concurrent apply lock | rejects when any `MigrationJournal.status === 'IN_PROGRESS'` exists | **PASS** |
| Journal/auditability | `MigrationJournal` stores migrationId, schemaVersion, targetEditionId, status, manifest snapshot, applied records (prev editionId, migratedAt), summary, timestamps, error | **PASS** |
| Rollback | `rollbackMigration` requires safe target; skips `ROLLED_BACK`; per-record revert uses previousEditionId; skips docs modified after `migratedAt` (+1s tolerance); marks journal rolled back | **PASS** |
| Financial snapshot verification | apply stores before/after financial snapshots in summary; discovery includes captured revenue and refunded orders | **PASS** |

## Financial Integrity

| Check | Observed | Status |
|---|---|---|
| Historical snapshots preserved | Order `itemsSnapshot`, Transaction `amount`/`created_at`, Order `totalAmount`/status not recalculated by migration logic | **PASS** |
| Mixed-edition orders | Orders with multiple distinct mapped editions marked `editionAttributionStatus='mixed'` and left unattributed; no forced single editionId | **PASS** |
| Empty snapshot ambiguity | Orders with empty `itemsSnapshot` recorded as ambiguous and skipped | **PASS** |
| Refund semantics | `orderService.markRefunded` only allows `success` or `failed` orders; blocks already refunded; stores audit log. Command Centre net revenue subtracts DB refunded orders and includes explicit note about no live gateway refund sync | **PASS** |
| Payment callback safety | No payment callback/webhook code changed to trust active edition pointer in reviewed 05C files; migration/edition attribution uses existing records. Public repo untouched. | **PASS (source review)** |

## Findings / Observations

1. **F-05C-005 (P2, Observation/Risk): Apply mode auto-creates target edition as ACTIVE by default when missing.** `runLegacyMigration` creates target with `status: manifest.initialStatus || 'ACTIVE'` and `isActiveOperational` true when ACTIVE. This can activate an edition during migration if manifest omits `initialStatus`. Guarded by isolated-migration env/URI checks, but behavior is high-impact and should require explicit operator intent.
2. **Guardrail is good but not foolproof.** URI rejection checks for `mongodb+srv://` or `prod`; a production-like non-prod-named URI could bypass string check. Environment gate and operational runbook remain necessary.
3. **Rollback modification detection uses `updatedAt/updated_at` with 1s tolerance.** Reasonable heuristic; records without timestamps or with same-second updates may be ambiguous. Journal stores migratedAt per record, which is good.
4. **No HTTP apply/rollback endpoint exposed.** Routes only expose discovery and dry-run. This reduces accidental execution risk but means operational apply/rollback is not available through audited admin API surface; tests/services invoke directly.
5. **Migration does not backfill `AuditLog.editionId`, `HackathonTeam.editionId`, or legacy Payment/PaymentAuditLog linkage.** Complete Data Ownership Matrix documents this boundary; acceptable if explicitly treated as compatibility boundary.

## Verdict
Migration/rollback and financial snapshot handling are **substantially sound** for isolated/admin-controlled use, with notable safety observations (auto-ACTIVE default, guardrail string match, no API apply/rollback). No blocking financial corruption path identified in source review.
