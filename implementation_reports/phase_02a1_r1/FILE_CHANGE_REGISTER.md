# File Change Register (Phase 02A.1-R1)
| File | Change | Purpose |
|---|---|---|
| `lakshya/server/src/controllers/teams.controller.js` | Modified | Closed team-invite payment bypass in `verifyInvite` (R1-A) |
| `lakshya/server/src/routes/coreMembers.routes.js` | Modified | Added `handleUpload` error classification (`413`/`400`) (R1-E) |
| `lakshya/server/src/controllers/coreMember.controller.js` | Modified | Wrapped `xlsx.read` in `try/catch` returning `400` (R1-E) |
| `lakshya/server/src/tests/phase02a1Security.test.js` | Modified | Expanded to 17 real-module tests (R1-A, B, D, E) |

