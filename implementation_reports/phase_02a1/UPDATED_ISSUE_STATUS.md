# Updated Issue Status (Phase 02A.1)

| Issue ID | Description | Previous Status | New Status | Evidence |
|---|---|---|---|---|
| **ISS-001** | Unauthenticated `coreMembers` mutations | Confirmed Critical | **Resolved** | `coreMembers.routes.js` + `phase02a1Security.test.js` (401/403/200) |
| **ISS-003** | Paid event bypass in `soloRegister`/`teamRegister` | Confirmed Critical | **Resolved** | `registrations.controller.js` + `phase02a1Security.test.js` (402/201) |
| **ISS-011** | Missing `requireAdmin` on `GET /api/alumni/submissions` | Confirmed High | **Resolved** | `alumni.routes.js` + `phase02a1Security.test.js` (401/403) |

