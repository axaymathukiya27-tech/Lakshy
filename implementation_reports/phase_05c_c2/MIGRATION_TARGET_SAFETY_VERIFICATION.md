# Phase 05C-C2 — Migration Target Safety Verification (`F-05C-005`)

- **Removed Static Token Bypass**: Eliminated `ISOLATED_MIGRATION_TOKEN='isolated-ephemeral-ok'` and string-matching on `lakshya_admin_test_` database names from `editionMigrationService.js`.
- **Positive Isolated Harness Binding (`isolatedMongo.js`)**:
  - `startIsolatedMongo()` registers each spawned ephemeral `mongod` instance (`dbName`, `port`, `uri`, `pid`) in an in-process `activeIsolatedTargets` registry (cleaned up on `stop()`).
  - `assertSafeMigrationTarget()` requires `ALLOW_ISOLATED_MIGRATION === 'true'`, rejects `mongodb+srv://` / `prod` URIs, AND requires `isTrustedIsolatedConnection(mongoose.connection) === true`.
- **Verified**: Static env tokens, missing flags, and fake dev-named connection objects (`lakshya_admin_test_fake`) are rejected (`403`) on both `apply` and `rollback`.

