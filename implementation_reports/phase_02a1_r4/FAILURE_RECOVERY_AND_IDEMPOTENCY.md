# Failure Recovery and Idempotency (Phase 02A.1-R4)
- **OTP Lifecycle**: Consumed only *after* atomic slot reservation succeeds; restored (`isUsed: false`) on post-consumption failure.
- **Compensating Rollback**: Deletes `Registration`, deletes `TeamMember`, restores `OtpVerification`, and decrements `confirmedMemberCount` (`$inc: -1`), logging any rollback error via `logger.error`.
- **Lease Expiry**: Expired leases (`expiresAt <= now`) are reclaimable by a new request incrementing `inviteFence`.

