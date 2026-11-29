# Database Compatibility Report (Phase 02A.1-R2)
- **Topology**: Compatible with both standalone MongoDB and replica sets (uses single-document atomic `findOneAndUpdate`, no multi-document transaction required).
- **Schema / Migration Impact**: None. `inviteLock` is an ephemeral boolean field set/unset via `$set`/`$unset` on `Team`.
- **Test DB Limitation**: `mongodb-memory-server` is not installed in `lakshya/server`; concurrent tests use a stateful in-memory atomic store simulating MongoDB single-document atomicity.

