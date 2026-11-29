# Atomic Fulfillment Architecture (Phase 02A.1-R4)
- **Authoritative Capacity Invariant**: `Team.confirmedMemberCount` incremented atomically via `Team.findOneAndUpdate` conditioned on `inviteLock.ownerId`, `inviteFence`, `inviteLock.expiresAt > now`, and `confirmedMemberCount < maxPaidMembers`.
- **Single-Document Atomicity**: Works on both standalone MongoDB and replica sets without requiring multi-document transactions.
- **Ticket Guard**: `await verifyFence()` is enforced immediately before `issueTicket()`.

