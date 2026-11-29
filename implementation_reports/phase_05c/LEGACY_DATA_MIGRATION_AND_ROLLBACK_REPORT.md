# Phase 05C — Legacy Data Migration & Rollback Report

- **Service**: `D:\Lakshya\lakshya-admin\server\src\services\editionMigrationService.js`
- **Journal Model**: `MigrationJournal` (`server/src/models/MigrationJournal.js`, collection `migration_journals`)

## 1. Discovery, Dry-Run & Apply Safety
- **Read-only Discovery** (`GET /api/editions/migration/discovery` or `discoverLegacyData()`): Reports collection counts, unattributed counts, orphaned `Registration` references, and pre-migration financial totals (`SUCCESS` transactions & `refunded` orders).
- **Dry-Run Mode (Default)** (`POST /api/editions/migration/dry-run` or `runLegacyMigration({ mode: 'dry_run' })`): Performs zero DB mutations; outputs planned attributions, ambiguous records (e.g. mixed-edition orders, empty `itemsSnapshot`), and orphaned records.
- **Apply Mode** (`mode: 'apply'`): Requires `ALLOW_ISOLATED_MIGRATION=true` AND rejects `mongodb+srv://` or `prod` URIs. Blocks concurrent `IN_PROGRESS` jobs (`409`), writes `MigrationJournal`, attributes `Event`, `Registration`, `Team`, `Ticket`, single-edition `Order`, and `Transaction` records, and leaves mixed-edition orders unattributed (`editionAttributionStatus: 'mixed'`).
- **Rollback** (`rollbackMigration(migrationId)`): Reverts `editionId` to `previousEditionId` from `MigrationJournal`, skipping any document modified after `migratedAt` so subsequent legitimate edits are never overwritten.

## 2. Production Migration Runbook (Future Execution)
1. Take verified `mongodump` / snapshot backup and verify restore in staging.
2. Deploy `EDITION_ISOLATION_ENABLED=false` compatibility build first.
3. Run `discoverLegacyData()` and `runLegacyMigration({ mode: 'dry_run' })`; review ambiguous/orphaned records.
4. Enable maintenance window, apply migration with manifest, verify before/after financial totals match 100%.
5. Build compound indexes if needed, then enable `EDITION_ISOLATION_ENABLED=true` after public compatibility is verified.

