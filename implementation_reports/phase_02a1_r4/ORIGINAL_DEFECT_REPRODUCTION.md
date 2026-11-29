# Original Defect Reproduction (Phase 02A.1-R4)
- **V03 Stale-Writer Defect**: `verifyFence()` was a separate `Team.exists` read before `TeamMember.create`, `Registration.create`, and `issueTicket()`, allowing a stale writer whose lease expired/reclaimed to commit writes.
- **Reproduction & Fix Verification**: `infraSmokeAndR3.test.js` (`V03 Real DB` test) deterministically verifies against real MongoDB 9.0 that a stale writer (`inviteFence: 1`, `ownerId: 'stale-owner'`) is rejected (`null`) by the atomic `Team.findOneAndUpdate` slot reservation when `inviteFence: 2` is held by a newer owner.

