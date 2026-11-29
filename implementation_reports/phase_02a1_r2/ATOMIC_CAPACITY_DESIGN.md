# Atomic Capacity Design (Phase 02A.1-R2)
- **Root Cause**: `verifyInvite` (`teams.controller.js`) previously performed `OtpVerification.findByIdAndUpdate` and `TeamMember.countDocuments` + `TeamMember.create` without atomic serialization, allowing concurrent requests to race on the last paid slot or reuse an OTP.
- **Selected Mechanism**:
  1. **Atomic OTP Consumption**: `OtpVerification.findOneAndUpdate({ _id, isUsed: false }, { $set: { isUsed: true } })` ensures an OTP can only be consumed once.
  2. **Atomic Per-Team Lock**: `Team.findOneAndUpdate({ _id: teamId, inviteLock: { $ne: true } }, { $set: { inviteLock: true } })` serializes concurrent `verifyInvite` calls per team on **any** MongoDB topology (standalone or replica set) with zero schema changes, released in `finally`.
  3. **Compensating Rollback**: `try/catch` rolls back `Registration.deleteOne` and `TeamMember.deleteOne` if `issueTicket` or `Registration.create` fails.

