# Failure Recovery and Idempotency (Phase 02A.1-R3)
- OTP is consumed only after lock + capacity are verified.
- On `TeamMember.create`, `Registration.create`, or `issueTicket` failure, `Registration.deleteOne`, `TeamMember.deleteOne`, and `OtpVerification` (`isUsed: false`) are rolled back with `logger.error` on failure.
- Expired leases (`expiresAt <= now`) can be reclaimed by a new request incrementing `inviteFence`, fencing out any stale writer.

