# Team-Invite Concurrency Review (REVIEW-04)
- **`verifyInvite` (`teams.controller.js`)**: Enforces `event.isPaid` -> `team.status === 'confirmed'`, confirmed leader `Registration`, and `currentConfirmedCount < leaderReg.memberCount` (HTTP `402` on violation).
- **Concurrency Observation (Non-Blocking)**: The `countDocuments` check followed by `TeamMember.create` is a check-then-act sequence without a MongoDB transaction. Under simultaneous parallel requests for the last paid slot, a race condition is theoretically possible; recommended for atomic/transactional hardening in Phase 02B/03.

