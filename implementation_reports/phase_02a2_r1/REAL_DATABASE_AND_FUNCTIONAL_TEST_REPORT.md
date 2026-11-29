# Real Database and Functional Test Report (Phase 02A.2-R1)
- **Command**: `cd d:\Lakshya\lakshya-admin\server; npm test` (`node --test src/tests/*.test.js`)
- **Result**: **1/1 suite passed, 5/5 tests passed, 0 failed, exit code 0**, natural process termination against real isolated MongoDB 9.0:
  1. `ISS-002`: Unauthenticated (`401`) & coordinator (`403`) `POST /api/auth/register` rejected.
  2. `ISS-010`: Deactivated user rejected (`401`); active coordinator `assignedEvents` populated (`200`).
  3. `ISS-004`: `/uploads/hackathon/test.xlsx` returns `404`.
  4. `ISS-005`: Path traversal returns `400 AppError` (not `500`).
  5. `ISS-015`: `AuditLog.details` redacts `newPassword` as `[REDACTED]`.

