# CONCURRENCY_AND_RECOVERY_VERIFICATION.md — Phase 02A.1-R2

## Scope

Review only. This report addresses the outstanding R2 concurrency, OTP lifecycle, partial-failure and data-integrity requirements. It does not reopen previously resolved Phase 02A.1 security findings.

All real-database evidence below came from an isolated MongoDB database `lakshya_r2_isolated` at `127.0.0.1:27028`. The production/local `lakshya` database at `127.0.0.1:27017` was not used.

## R2-V02 — Lock correctness and recovery

### Actual order in `verifyInvite`

`server/src/controllers/teams.controller.js`:

- lines 108–110: team lookup and leader ownership check
- lines 112–113: invited member lookup by email
- lines 116–120: active OTP lookup with `+otpHash`
- lines 123–129: expiry and attempt-limit checks
- lines 131–136: bcrypt OTP comparison
- lines 139–146: atomic OTP consumption
- lines 149–153: lock acquisition
- lines 154–157: lock-contention handling and OTP reset
- lines 163–187: duplicate-registration and paid-capacity validation
- line 191: `TeamMember.create`
- line 199: `Registration.create`
- lines 203–211: `issueTicket`
- lines 220–228: compensating rollback
- lines 229–231: unconditional lock release

### Verified concurrency behavior against real MongoDB

| Scenario | Required result | Actual result | Finding |
|---|---|---|---|
| Two different invitations, one remaining paid slot | 200 + 402/409, only one new member/ticket | **200 + 200**, 2 new members, 2 new registrations, 2 tickets | **Paid-capacity violation** |
| Three concurrent invitations, two remaining paid slots | 2×200 + 1×402/409, at most two new members | **3×200**, 3 new members, 3 new registrations, 3 tickets | **Paid-capacity violation** |
| Same invitation accepted twice concurrently | 200 + 400 | 200 + 400, one member/ticket | Duplicate OTP protection works |
| Temporary lock contention | 409, OTP reusable | 409, OTP restored to unused, retry 200 | Contention-reset path works when a real lock field is manually present |
| Restart/interrupted ownership | No permanent lock; safe recovery | No persistent lock exists at all; no recovery mechanism exists | Ineffective lock, not a safe recovery design |

The mocked test `phase02a1Concurrency.test.js` asserted one success and one 402/409 for the one-slot race. That result comes from its own in-memory `teamState.inviteLock` implementation at lines 13–50, not from Mongoose or MongoDB. Real module execution with a real database contradicts it.

### Assessment

The lock does not serialize real operations. See `LOCK_AND_SCHEMA_VERIFICATION.md` for wire-level evidence that Mongoose strips the undeclared `inviteLock` update. The release path also has no ownership check, and there is no stale-operation fencing or recovery path.

## R2-V03 — OTP consumption lifecycle

### Actual order

OTP validation happens before lock acquisition. Atomic consumption happens at line 139, before the lock attempt at line 149 and before capacity validation at lines 183–186.

### Verified behavior

| Requirement | Result | Evidence |
|---|---|---|
| Duplicate concurrent acceptance of same invitation | Pass | Real DB: statuses `[200,400]`; one member and one ticket; second message `OTP has already been used. Please request a new invite.` |
| Temporary contention does not permanently consume invitation | Pass for the 409 path only | Real DB: manual `inviteLock=true` produced 409; OTP `isUsed=false`; after manual unlock the same OTP returned 200. |
| Capacity rejection does not consume invitation | **Fail** | Source: capacity `return error(...402...)` at lines 172/181/185 occurs after consumption and has no OTP reset. Real DB capacity rejection was not produced because the lock was ineffective; the same defect is confirmed by the partial-failure retry below. |
| Ticket/DB failure does not consume invitation | **Fail** | Real DB injected QR failure: request returned 500, rollback succeeded, but OTP remained `isUsed=true`; retry returned 400 `No active OTP found...`. |
| Expiration enforcement | Pass | Expiry checked at lines 123–126 before consumption; expired record deleted and 400 returned. |
| Attempt limit | Pass | Attempts checked at lines 127–129 and incremented only on bcrypt mismatch at lines 131–135. |
| Participant ownership | Partial | Member is resolved from `memberEmail`; same-invite reuse is blocked. The OTP `context.teamId` written by `initiateInvite` is not checked by `verifyInvite`. This is pre-existing and not introduced by R2, but it is not evidence of team-bound ownership. |

### Conclusion

Atomic OTP consumption works for duplicate requests, and the specific contention branch correctly restores the OTP. However, consuming before capacity/commit creates permanently consumed invitations after capacity rejection or post-consumption failure. This violates the R2 retry requirement.

## R2-V04 — Partial failure and data integrity

### Compensating rollback observed with real MongoDB

An actual QR generation failure was injected by replacing `QRCode.toDataURL` during one request in the isolated harness only; it was restored immediately afterward. Real `issueTicket`, `Ticket` model, `Registration` model and `TeamMember` model were used.

Result:

```json
{
  "qrFailureInjected": true,
  "failedStatus": 500,
  "afterFailure": {
    "inviteLock": "<absent>",
    "teamMembers": 1,
    "confirmedMembers": 1,
    "registrations": 1,
    "tickets": 0,
    "otpUsed": [true]
  },
  "retryStatus": 400,
  "retryMessage": "No active OTP found for this email. Please send a new invite."
}
```

The `TeamMember` and `Registration` created before the ticket failure were deleted; no ticket or orphan registration remained for that scenario. However, the invitation was permanently consumed and could not be retried.

### Source-level failure analysis

| Failure point | Behavior | Integrity result |
|---|---|---|
| `TeamMember.create` fails | `createdMember` remains false; error thrown; lock release attempted; OTP stays consumed | No orphan member, but invitation consumed |
| `Registration.create` fails | Created member deleted in catch; OTP stays consumed | No orphan registration, but invitation consumed |
| `issueTicket` fails | Real DB confirms member and registration rollback; OTP stays consumed | No orphan ticket/registration in tested case, but invitation consumed |
| Rollback deletion fails | `.catch(() => {})` at lines 223 and 226 silently ignores failure | Orphan `Registration` or `TeamMember` can remain; registration default status is `confirmed`, so unpaid attendance eligibility can remain |
| Lock release fails | `.catch(() => {})` at line 230 silently ignores failure | If lock persistence is corrected, team can remain locked with no recovery |
| Server terminates between writes | No transaction and no recovery record | Partial state can remain; consumed OTP and any lock state persist |
| Successful request retried | Real DB: first 200, retry 400; counts unchanged | No duplicate member/registration/ticket observed |

### Assessment

Rollback works for the single tested ticket-failure case, but the design is not failure-safe overall:

- rollback and release errors are swallowed;
- there is no transaction across member, registration and ticket writes;
- OTP is not restored after most post-consumption failures;
- a server termination can leave partial confirmed state;
- a paid-capacity rejection after consumption consumes the invitation.

## Consolidated correction specification

One correction cycle should address all of the following together:

1. **Make the lock real and owned.** Declare persistent lock state in the Team schema or use a dedicated lock collection keyed by `teamId`. Each acquisition must store a unique `ownerId` and a monotonically increasing fence/generation. Do not rely on an undeclared field or a bare boolean.
2. **Acquire and release conditionally.** Acquire only when unlocked or safely reclaimable after lease expiry. Release only when `ownerId` and fence still match the requesting operation. Never unconditionally unset the lock.
3. **Fence stale operations.** Before every capacity-sensitive write, verify the current owner/fence/lease is still the requesting operation. If it is not, abort without writing. When reclaiming an expired lease, increment the fence first so the former owner cannot commit later.
4. **Reorder OTP consumption.** Validate team, OTP, capacity and lock first. Consume the OTP only after the lock is held and capacity is confirmed. If any later step fails, restore the exact challenge while still holding the lock, or roll back the entire operation in a transaction where the deployment topology supports it.
5. **Make rollback observable.** Do not silently swallow rollback or lock-release failures. Record them, retry idempotently, and expose a reconciliation path that removes orphan confirmed registrations/tickets and frees abandoned locks.
6. **Enforce capacity at commit.** Re-check paid capacity under the lock immediately before `TeamMember.create`, and make the member/registration writes conditional on the held fence so overlapping operations cannot exceed `leaderReg.memberCount`.
7. **Add real MongoDB regression coverage.** Replace the in-memory concurrency assertions with isolated-database integration tests covering one slot/two invitations, two slots/three invitations, same-invite duplication, lock persistence and restart, contention retry, ticket failure, rollback failure, successful retry, and final record consistency.

## Overall conclusion

**Targeted implementation correction is required.** The current R2 implementation permits real paid-capacity violations and can leave invitations permanently unusable after failure.
