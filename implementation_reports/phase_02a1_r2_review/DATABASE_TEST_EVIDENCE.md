# DATABASE_TEST_EVIDENCE.md — Phase 02A.1-R2

## Environment discovery

| Check | Result |
|---|---|
| Docker | `Docker version 29.9.2, build a82e528`; daemon server `29.9.2`; local images only `postgres:16-alpine`, `redis:7-alpine` |
| `mongodb-memory-server` | not installed (`node_modules/mongodb-memory-server` and `node_modules/mongodb-memory-server-core` absent) |
| System MongoDB service | `MongoDB Server (MongoDB)` running, config points to `C:\Program Files\MongoDB\Server\9.0\data`, port 27017, database URI in `.env` is `mongodb://127.0.0.1:27017/lakshya` — treated as production/local project data and **not used** |
| Installed local `mongod` | `C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe` available |
| Isolated instance | Started on `127.0.0.1:27028`, temp dbpath `C:\Users\Admin\AppData\Local\Temp\opencode\r2-mongo-data`, database `lakshya_r2_isolated`, no auth, localhost only |
| Cleanup | Isolated listener stopped after testing; port 27028 confirmed closed; only system mongod on 27017 remained |

No dependency was installed. No Docker image was pulled. No source or test file in the repository was changed.

## Classification of test evidence

| Suite / harness | Classification |
|---|---|
| `server/src/tests/phase02a1Concurrency.test.js` | Mocked concurrency test. Uses a stateful in-memory `teamState.inviteLock` store at lines 13–50 and mocked models. **Not** a real MongoDB integration test. |
| `server/src/tests/phase02a1Security.test.js` | Real app/routes/controllers and real `calculateLineItem`, but DB models, ticket service and event config are mocked. **Not** a real persistence test. |
| `server/src/tests/pricingEngine.test.js` | Legacy suite with inline reimplemented pricing functions; does not import the real pricing service. |
| Temporary isolated harness in `C:\Users\Admin\AppData\Local\Temp\opencode\` | Real Mongoose models, real `app.js`, real `teams.controller.js`, real `Ticket`/`Registration`/`TeamMember`/`OtpVerification` collections against isolated MongoDB. External email transport disabled by empty `RESEND_API_KEY`; QR failure injected in one scenario only and restored. This is the only real-database evidence. |

## Real database harness setup

The harness explicitly connected to:

```json
{
  "uri": "mongodb://127.0.0.1:27028/lakshya_r2_isolated",
  "db": "lakshya_r2_isolated",
  "mongoose": "8.23.0",
  "collections": ["users", "teams", "teammembers", "registrations", "otpverifications", "tickets"],
  "paidEvent": {
    "id": "69b2eaa48b7ea53b03528423",
    "slug": "24-hours-hackathon",
    "isPaid": true
  },
  "freeEvent": {
    "id": "69b2eaa48b7ea53b0352842b",
    "slug": "techtrace",
    "isPaid": false
  },
  "resendConfigured": false
}
```

`JWT_SECRET` was set locally. `RESEND_API_KEY` was explicitly empty; logs show `Resend is not initialized` and no real email or OTP was sent. Ticket QR generation used the real local `qrcode` library except in the injected-failure scenario.

## Real schema and wire evidence

Mongoose command monitoring produced:

```text
QUERY_BEFORE_CAST={"_id":"...","inviteLock":{"$ne":true}}
UPDATE_BEFORE_CAST={"$set":{"inviteLock":true}}
QUERY_AFTER_CAST={"_id":"...","inviteLock":{"$ne":true}}
UPDATE_AFTER_CAST={"$set":{"inviteLock":true}}
WIRE_FINDANDMODIFY={"findAndModify":"teams","query":{"_id":"...","inviteLock":{"$ne":true}},"new":true,"update":{"$setOnInsert":{"createdAt":"..."},"$set":{"updatedAt":"..."}}}
RESULT={"acquire1Returned":true,"acquire1LeanHasInviteLock":false,"rawAfter1HasInviteLock":false,"rawAfter2HasInviteLock":false}
```

The `inviteLock` update is not sent to MongoDB. Raw collection inspection confirms the field is never persisted.

## Required targeted scenarios — actual results

### Two concurrent requests, one paid slot

```json
{
  "statuses": [200, 200],
  "bodies": [
    "Member 1 has been added to your team!",
    "Member 2 has been added to your team!"
  ],
  "final": {
    "inviteLock": "<absent>",
    "teamMembers": 3,
    "confirmedMembers": 3,
    "registrations": 3,
    "tickets": 2,
    "otpUsed": [true, true]
  }
}
```

Result: **capacity violation**. Paid capacity was leader + 1 slot; leader + 2 members were created.

### Three concurrent requests, two paid slots

```json
{
  "statuses": [200, 200, 200],
  "bodies": [
    "Member 1 has been added to your team!",
    "Member 2 has been added to your team!",
    "Member 3 has been added to your team!"
  ],
  "final": {
    "inviteLock": "<absent>",
    "teamMembers": 4,
    "confirmedMembers": 4,
    "registrations": 4,
    "tickets": 3,
    "otpUsed": [true, true, true]
  }
}
```

Result: **capacity violation**. Paid capacity was leader + 2 slots; leader + 3 members were created.

### Concurrent acceptance of the same invitation

```json
{
  "statuses": [200, 400],
  "bodies": [
    "Member 1 has been added to your team!",
    "OTP has already been used. Please request a new invite."
  ],
  "final": {
    "inviteLock": "<absent>",
    "teamMembers": 2,
    "confirmedMembers": 2,
    "registrations": 2,
    "tickets": 1,
    "otpUsed": [true]
  }
}
```

Result: duplicate same-OTP acceptance was prevented.

### Temporary lock contention and valid retry

```json
{
  "contendedStatus": 409,
  "contendedMessage": "Another invitation is currently being processed for this team. Please retry.",
  "afterContention": {
    "inviteLock": true,
    "teamMembers": 1,
    "confirmedMembers": 1,
    "registrations": 1,
    "tickets": 0,
    "otpUsed": [false]
  },
  "retryStatus": 200,
  "retryMessage": "Member 1 has been added to your team!",
  "final": {
    "inviteLock": "<absent>",
    "teamMembers": 2,
    "confirmedMembers": 2,
    "registrations": 2,
    "tickets": 1,
    "otpUsed": [true]
  }
}
```

Result: contention reset path works only when a lock field is already present. It does not occur naturally because the production update path never persists the field.

### Partial-write failure caused by real ticket generation failure

```json
{
  "qrFailureInjected": true,
  "failedStatus": 500,
  "failedMessage": "Internal server error",
  "afterFailure": {
    "inviteLock": "<absent>",
    "teamMembers": 1,
    "confirmedMembers": 1,
    "registrations": 1,
    "tickets": 0,
    "otpUsed": [true]
  },
  "retryStatus": 400,
  "retryMessage": "No active OTP found for this email. Please send a new invite.",
  "final": {
    "inviteLock": "<absent>",
    "teamMembers": 1,
    "confirmedMembers": 1,
    "registrations": 1,
    "tickets": 0,
    "otpUsed": [true]
  }
}
```

Result: member/registration rollback succeeded, but the invitation was permanently consumed.

### Legitimate free invitation

```json
{
  "event": {
    "id": "69b2eaa48b7ea53b0352842b",
    "slug": "techtrace",
    "isPaid": false
  },
  "status": 200,
  "message": "Member 1 has been added to your team!",
  "final": {
    "inviteLock": "<absent>",
    "teamMembers": 2,
    "confirmedMembers": 2,
    "registrations": 2,
    "tickets": 1,
    "otpUsed": [true]
  }
}
```

Result: legitimate free acceptance works.

### Successful request retried

```json
{
  "firstStatus": 200,
  "retryStatus": 400,
  "retryMessage": "No active OTP found for this email. Please send a new invite.",
  "final": {
    "inviteLock": "<absent>",
    "teamMembers": 2,
    "confirmedMembers": 2,
    "registrations": 2,
    "tickets": 1,
    "otpUsed": [true]
  }
}
```

Result: no duplicate records were created.

## Existing 42-test suite — independently executed without `--forceExit`

Precheck:

```text
JEST_PRECHECK=none
```

Command:

```powershell
$env:NODE_OPTIONS = "--experimental-vm-modules"
npx jest --runInBand --detectOpenHandles
```

Timestamps and exit code:

```text
TEST_START=2026-11-27T18:07:45.8952835+05:30
TEST_END=2026-11-27T18:08:11.3218215+05:30
EXIT_CODE=0
```

Actual result:

```text
(node:30188) ExperimentalWarning: VM Modules is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:30188) [MONGOOSE] Warning: Duplicate schema index on {"normalizedReferralCode":1} found. This is often due to declaring an index using both "index: true" and "schema.index()". Please remove the duplicate index definition.
PASS src/tests/phase02a1Concurrency.test.js (11.959 s)
PASS src/tests/phase02a1Security.test.js (6.687 s)
PASS src/tests/pricingEngine.test.js

Test Suites: 3 passed, 3 total
Tests:       42 passed, 42 total
Snapshots:   0 total
Time:        19.648 s
Ran all test suites.
EXIT_CODE=0
```

Jest terminated naturally. No `Force exiting Jest` message appeared, and `--forceExit` was not used.

## Repository integrity

Final Git state after all review activity:

```text
## fix/phase-02a1-public-backend-security
HEAD e385f596eeb3142d105a9a001d2bd5c0820fb6ef
 M client/package-lock.json
 M server/package-lock.json
 M server/src/controllers/coreMember.controller.js
 M server/src/controllers/registrations.controller.js
 M server/src/controllers/teams.controller.js
 M server/src/models/Ticket.js
 M server/src/routes/alumni.routes.js
 M server/src/routes/coreMembers.routes.js
 M server/src/services/ticketService.js
?? server/src/tests/phase02a1Concurrency.test.js
?? server/src/tests/phase02a1Security.test.js
```

`git diff --check` was clean. The four pre-existing modified files retained their recorded SHA-256 hashes:

| File | SHA-256 |
|---|---|
| `client/package-lock.json` | `F2877BB93DD9311667EB64BB96CD17580BE6395E8AA578066B223E39AAA79B8E` |
| `server/package-lock.json` | `A86D407BFE54F8EB056743BE1D3FF06449ECDF37973C3DA562D132B88AF3B64E` |
| `server/src/models/Ticket.js` | `71F206051C6788FA87ED7565D6779A126304ACA30886A4D19C600609DCFF1C34` |
| `server/src/services/ticketService.js` | `44A0CC262AA328471F37B7BC231877C0242C6BE2B453B984787905EB762027E8` |

No production database records were modified. The only database written was the isolated `lakshya_r2_isolated` database, which was dropped/recreated by the harness and left on the temporary local instance that has been stopped.
