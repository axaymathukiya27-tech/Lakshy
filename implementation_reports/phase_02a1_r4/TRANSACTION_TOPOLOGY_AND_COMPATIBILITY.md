# Transaction Topology and Compatibility (Phase 02A.1-R4)
- **Topology**: Compatible with both standalone MongoDB (local `mongod` 9.0) and replica-set deployments.
- **Backward Compatibility**: `Team.js` defaults `inviteFence: 0` and `confirmedMemberCount: 0`; existing `Team` documents require no migration (`$or: [{ confirmedMemberCount: { $lt: maxPaidMembers } }, { confirmedMemberCount: { $exists: false } }]`).

