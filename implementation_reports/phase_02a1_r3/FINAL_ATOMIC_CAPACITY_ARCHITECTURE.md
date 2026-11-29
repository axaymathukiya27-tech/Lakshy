# Final Atomic Capacity Architecture (Phase 02A.1-R3)
- **Schema (`Team.js`)**: `inviteFence: { type: Number, default: 0 }` and `inviteLock: { ownerId: String, expiresAt: Date }`.
- **Acquire**: `Team.findOneAndUpdate({ _id, $or: [unlocked, expired] }, { $inc: { inviteFence: 1 }, $set: { 'inviteLock.ownerId': ownerId, 'inviteLock.expiresAt': leaseUntil } })`.
- **Fence**: `verifyFence()` checks `Team.exists({ _id, 'inviteLock.ownerId': ownerId, inviteFence: fence, 'inviteLock.expiresAt': { $gt: new Date() } })` before OTP consumption, `TeamMember.create`, and `Registration.create`.
- **Release**: Conditional `Team.findOneAndUpdate({ _id, 'inviteLock.ownerId': ownerId, inviteFence: fence }, { $unset: { inviteLock: 1 } })` in `finally`.

