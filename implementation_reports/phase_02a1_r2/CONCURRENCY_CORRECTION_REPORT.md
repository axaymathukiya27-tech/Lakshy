# Concurrency Correction Report (Phase 02A.1-R2)
- **File Modified**: `d:\Lakshya\lakshya\server\src\controllers\teams.controller.js` (`verifyInvite`).
- **Before**: Concurrent `verifyInvite` requests could both pass `countDocuments < memberCount` before either wrote `TeamMember`.
- **After**: Concurrent requests contend on `Team.findOneAndUpdate({ _id: teamId, inviteLock: { $ne: true } })` and `OtpVerification.findOneAndUpdate({ _id, isUsed: false })`, guaranteeing at most 1 succeeds for 1 remaining slot.

