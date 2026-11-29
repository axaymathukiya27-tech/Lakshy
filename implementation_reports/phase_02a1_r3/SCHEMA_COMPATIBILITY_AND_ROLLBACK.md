# Schema Compatibility and Rollback (Phase 02A.1-R3)
- **Backward Compatibility**: `inviteFence` defaults to `0` and `inviteLock` is optional; existing `Team` documents require no migration.
- **Rollback**: `git checkout -- server/src/models/Team.js server/src/controllers/teams.controller.js server/src/tests/phase02a1Security.test.js server/src/tests/phase02a1Concurrency.test.js`.

