# Existing Data Compatibility and Recovery (Phase 02B.3)
- `reconcileAllTeams({ dryRun: true })` performs a read-only audit of all `Team` documents without mutating records.
- `reconcileAllTeams({ dryRun: false })` is idempotent (`updated: 0` on repeat runs) and preserves all existing `Team._id`, `Registration`, and `Payment` history.
- Compatible with both standalone MongoDB and replica-set deployments.

