# Consolidated Blocking Findings (Phase 02A.1-R3)
1. **R2-V01 (Ineffective lock)**: `inviteLock` was undeclared in `Team.js` (`strict: true` stripped it). **Fixed** by declaring `inviteFence: Number` and `inviteLock: { ownerId: String, expiresAt: Date }` in `Team.js`.
2. **R2-V02 (No ownership/fencing/lease)**: Bare boolean lock had no owner, fence, or expiry. **Fixed** with `ownerId = crypto.randomUUID()`, `$inc: { inviteFence: 1 }`, 15s `expiresAt` lease, `verifyFence()` before writes, and conditional release matching `{ ownerId, inviteFence }`.
3. **R2-V03 (OTP consumed before lock/capacity)**: **Fixed** by moving `OtpVerification.findOneAndUpdate` *after* lock acquisition and paid-capacity validation, and restoring `isUsed: false` on post-consumption failure.
4. **R2-V04 (Swallowed rollback/release errors)**: **Fixed** by logging rollback/release errors via `logger.error` instead of `.catch(() => {})`.

