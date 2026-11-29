# LOCK_AND_SCHEMA_VERIFICATION.md — Phase 02A.1-R2

## Scope and basis

Targeted read-only review of the R2 team-invitation concurrency fix. No application source, test, Git, production database, dependency, payment, email or OTP state was modified. Real database work was performed only against a newly created isolated local MongoDB database `lakshya_r2_isolated` on `127.0.0.1:27028`; the existing local MongoDB service on port 27017 (`lakshya`) was not used.

Primary evidence:

- `D:\Lakshya\lakshya\server\src\controllers\teams.controller.js`
- `D:\Lakshya\lakshya\server\src\models\Team.js`
- Installed Mongoose `8.23.0` (declared `^8.4.0` in `server/package.json`)
- Actual Mongoose query execution and MongoDB command monitoring against isolated MongoDB
- Seven reports in `D:\Lakshya\implementation_reports\phase_02a1_r2\`

## R2-V01 — Actual Mongoose schema compatibility

### Verified schema state

`server/src/models/Team.js` declares only:

- `eventId`
- `leaderId`
- `teamName`
- `status`
- Mongoose metadata paths `_id`, `createdAt`, `updatedAt`, `__v`

`inviteLock` is **not declared**.

Observed settings from the live model:

```json
{
  "mongoose": "8.23.0",
  "schemaStrict": true,
  "schemaStrictQuery": false,
  "inviteLockDeclared": false,
  "queryStrictOverrides": "none in teams.controller.js"
}
```

There is no `strict: false`, `strictQuery` override, `.set('strict', ...)`, or query-level strict option in `teams.controller.js`.

### Actual update casting and wire evidence

The Mongoose Query object retains the field before and after `cast()`:

```text
QUERY_BEFORE_CAST={"_id":"...","inviteLock":{"$ne":true}}
UPDATE_BEFORE_CAST={"$set":{"inviteLock":true}}
QUERY_AFTER_CAST={"_id":"...","inviteLock":{"$ne":true}}
UPDATE_AFTER_CAST={"$set":{"inviteLock":true}}
```

However, MongoDB command monitoring shows the actual `findAndModify` command sent to the server:

```json
{
  "findAndModify": "teams",
  "query": { "_id": "...", "inviteLock": { "$ne": true } },
  "new": true,
  "update": {
    "$setOnInsert": { "createdAt": "..." },
    "$set": { "updatedAt": "..." }
  }
}
```

`inviteLock` is absent from the update sent to MongoDB. Mongoose `strict: true` strips the undeclared `$set` path at execution time even though `Query.getUpdate()` still displays it before execution.

### Actual persistence evidence

Raw `teams` collection inspection after the first `findOneAndUpdate`:

```json
{
  "acquire1Returned": true,
  "acquire1LeanHasInviteLock": false,
  "rawAfter1HasInviteLock": false,
  "rawAfter1InviteLock": undefined
}
```

A second identical acquisition also succeeded:

```json
{
  "acquire2Returned": true,
  "rawAfter2HasInviteLock": false,
  "rawAfter2InviteLock": undefined
}
```

After disconnecting and reconnecting to the same isolated database, a further acquisition still succeeded:

```json
{
  "acquireAfterRestartReturned": true,
  "afterRestartInviteLock": undefined
}
```

After the production `$unset` release path:

```json
{
  "afterReleaseHasField": false
}
```

### Conclusion for R2-V01

The report claim that `inviteLock` requires “zero schema changes” and works on all MongoDB topologies is not supported by actual behavior.

- The lock field is not declared in the Team schema.
- The update is stripped by Mongoose strict mode and never persisted.
- The query filter keeps `inviteLock: {$ne: true}`, but because the field is absent on every document, the condition is true for every attempt.
- The result is an **ineffective lock**, not a persistent lock.
- The in-memory atomic-store tests in `phase02a1Concurrency.test.js` assert behavior that real Mongoose/MongoDB does not provide.

If the field were made persistent by declaring it in the schema or by disabling strict mode, the current boolean design would still be unsafe: it has no owner, no fencing token, no recovery path, and an unconditional release. A process terminated while holding a persistent boolean lock would leave the team locked indefinitely.

## R2-V02 — Lock correctness and recovery

### Source lifecycle

`teams.controller.js`:

1. OTP is atomically consumed at lines 139–146.
2. Lock is acquired at lines 149–153 using `Team.findOneAndUpdate({ _id, inviteLock: {$ne:true} }, {$set:{inviteLock:true}})`.
3. Lock contention resets that OTP to unused and returns 409 at lines 154–157.
4. Capacity and duplicate checks run at lines 163–187.
5. Writes occur at lines 191, 199 and 203–211.
6. Lock is released unconditionally in `finally` at lines 229–231 with `$unset: { inviteLock: 1 }`.

### Findings

| Requirement | Result | Evidence |
|---|---|---|
| Only one request can acquire the team lock | **No** | Real DB: two sequential acquisitions both returned documents; two concurrent paid invitations both returned 200. |
| Lock acquisition failure handled | Source-level yes, real effect no | 409 path exists, but the real DB lock never blocks. Mock test passes only because it implements its own lock store. |
| Release only by owner | **No** | Release has no owner/token check; any code reaching `finally` unsets the field. |
| Failed request cannot release another request's lock | Not provable; design has no ownership | With a real persisted field, unconditional release could clear another owner's lock. |
| Temporary contention does not permanently invalidate invitations | Contention path itself resets OTP | Real DB: manual lock → 409, OTP restored to unused, retry returned 200 after lock removal. |
| Restart does not permanently lock team | Currently no lock is persisted, so no lockout; design has no recovery if persistence is corrected | Restart probe: field absent before and after reconnect; no recovery query exists. |
| Recovery cannot permit overlapping paid operations | **No** | No fencing/ownership and no capacity-safe recovery path. |
| All membership-writing paths respect capacity invariant | **No for invitation path** | Real DB produced 3 confirmed members for paid capacity 2 and 4 for capacity 3. Checkout/fulfillment create order-scoped teams, but invite acceptance bypasses the invariant. |

## Smallest safe correction direction

A bare boolean or a simple expiring boolean is insufficient. The smallest safe correction should include all of the following in one change:

1. Declare persistent lock state in the Team schema or use a dedicated lock collection keyed by `teamId`.
2. Give each acquisition an `ownerId` and a monotonically increasing `fence`/generation token.
3. Acquire atomically only when unlocked or when a lease is expired.
4. Release only with a conditional filter matching both `ownerId` and fence; never unconditionally unset.
5. Before each capacity-sensitive write, re-check ownership/fence/lease validity so a stale operation cannot commit after lease loss.
6. Reclaim after crash using expiry plus fencing, so the old owner is invalidated before a new owner proceeds.
7. Move OTP consumption after lock acquisition and after capacity validation, and restore the exact challenge on any post-consumption failure while still holding the lock.

A correction that only adds `inviteLock: Boolean` to the schema, or only adds a TTL without ownership and fencing, would not satisfy the stated recovery requirements.

## Overall conclusion

**The R2 lock mechanism is not schema-compatible and does not serialize real MongoDB operations.** It creates an unresolved paid-capacity violation. Targeted correction is required before Phase 02A.1 can be approved.
