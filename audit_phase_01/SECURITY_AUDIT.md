# Security Audit (A07)

Inspected `d:\Lakshya\lakshya` and `d:\Lakshya\lakshya-admin` (read-only). No intrusive or destructive testing performed.

## 1. Critical Security Findings
1. **Unauthenticated Core Team Mutation (`lakshya/server/src/routes/coreMembers.routes.js:12-18`)**: `POST /api/core-members/import`, `PUT /:id`, `DELETE /:id` have zero auth/role checks and unbounded `multer.memoryStorage()`, allowing anyone to overwrite `coreTeam.json` or trigger OOM.
2. **Public Coordinator Self-Registration (`lakshya-admin/server/src/routes/auth.js:9`, `auth.validation.js:16`)**: `POST /api/auth/register` is unauthenticated and allows `role: 'coordinator'`, letting anyone create a coordinator account.
3. **Paid Event Payment Bypass (`lakshya/server/src/controllers/registrations.controller.js:24-201`)**: `POST /api/registrations/solo` and `/team` compute `pricingSnapshot` but never verify `subtotal === 0`, immediately creating `confirmed` registrations and issuing tickets.
4. **Publicly Exposed Uploads Directory (`lakshya-admin/server/src/app.js:86`)**: `express.static('uploads')` serves `uploads/hackathon/*` spreadsheets containing participant PII without authentication.
5. **Path Traversal in Hackathon Import (`lakshya-admin/server/src/controllers/hackathonController.js:48-58`)**: `req.body.fileName` is joined into `path.join(..., 'uploads', 'hackathon', fileName)` without `path.basename`.

## 2. High Severity Findings
- **Stale JWT & Missing DB Re-check (`lakshya-admin/server/src/middleware/auth.js:4-17`)**: `protect` trusts decoded JWT without querying MongoDB; deactivated users retain access, and `req.user.assignedEvents` is never populated.
- **Missing Coordinator Event-Scoping (`lakshya-admin/server`)**: Coordinators can access any user (`GET /api/users/:id`), mark attendance/tickets for unassigned events, view all teams/registrations, and export all participants/attendance.
- **Broken Admin Check on Alumni PII (`lakshya/server/src/routes/alumni.routes.js:11`)**: `GET /api/alumni/submissions` only checks `authenticate`, not `requireAdmin`.
- **IDOR on Team Endpoints (`lakshya/server/src/controllers/teams.controller.js:181-262`)**: `GET /api/teams/:teamId` and `/registration/:registrationId` lack membership/ownership checks.
- **Pre-OTP PII Enumeration (`lakshya/server/src/controllers/registrations.controller.js:378-394`)**: `verifyMemberInitiate` returns full `memberProfile` before OTP verification.
- **Plaintext Password Logging & Storage**: `auditLog('RESET_PASSWORD')` logs `req.body.newPassword` in `AuditLog.details`; `BulkEmailRecipient` stores plaintext `password` in DB.
- **Public `/sysinfo` Endpoint (`lakshya/server/src/app.js:88-97`)**: Leaks host OS, arch, uptime, and memory.

## 3. Medium / Positive Controls
- **Positive**: Razorpay HMAC-SHA256 verification uses `crypto.timingSafeEqual`; webhook uses `express.raw` + `WebhookEvent` deduplication; `helmet` is enabled on both servers.
- **Medium**: `lakshya/server` uses `Math.random()` for auth OTPs; `lakshya-admin/server` lacks `app.set('trust proxy', 1)` for rate limiting; `superadmin` bypasses `verifyAdminPassword`; `teamRegistrationSchema` strips `members`; unescaped `$regex` across 12+ admin services.

