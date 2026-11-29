# Phase 05C-C1 — Migration & Lifecycle Safety Report (F-05C-005 & F-05C-006)

## 1. Migration Safety Corrections (`F-05C-005`)
- **File**: `D:\Lakshya\lakshya-admin\server\src\services\editionMigrationService.js`
- **No Implicit `ACTIVE` Creation**:
  - Removed `manifest.initialStatus || 'ACTIVE'`.
  - Missing target editions now fail (`400`) unless `manifest.allowCreateTarget === true`, in which case the created edition defaults strictly to `status: 'DRAFT'` and `isActiveOperational: false`.
  - Any manifest passing `initialStatus: 'ACTIVE'` is rejected (`400`).
- **Strengthened Isolated Database Guard (`assertSafeMigrationTarget`)**:
  - Requires `ALLOW_ISOLATED_MIGRATION=true`, rejects `mongodb+srv://` or `prod` URIs, AND requires an isolated test DB marker (`mongoose.connection.name.startsWith('lakshya_admin_test_')` or `ISOLATED_MIGRATION_TOKEN === 'isolated-ephemeral-ok'`).
  - Enforced on both `runLegacyMigration({ mode: 'apply' })` and `rollbackMigration()`.

## 2. Lifecycle Handover Caveat (`F-05C-006`)
- `FestivalEdition` enforces at most one `isActiveOperational: true` document via partial unique index.
- Sequential handover (`close_existing` -> `activate` via conditional `findOneAndUpdate`) prevents dual-active editions, though on standalone MongoDB without multi-document transactions a crash between the two writes can leave zero active editions until retried.

