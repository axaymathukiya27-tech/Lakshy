# Phase 02A — Critical Security Remediation Plan (B09)

## Batch 1: Public Server Auth & Payment Bypass (`lakshya/server`)
- **Issues**: ISS-001 (`coreMembers.routes.js`), ISS-003 (`registrations.controller.js`), ISS-011 (`alumni.routes.js`).
- **Scope**: Add `authenticate` + `requireAdmin` + Multer limits to `coreMembers.routes.js`; enforce `pricingSnapshot.subtotal === 0` in `soloRegister`/`teamRegister`; add `requireAdmin` to `GET /api/alumni/submissions`.
- **Regression Tests**: `supertest` 401/403 checks on unauthenticated/participant requests; 400/402 check on paid `soloRegister`.
- **Rollback**: Revert route/controller middleware commits.

## Batch 2: Admin Server Auth, Uploads & Path Traversal (`lakshya-admin/server`)
- **Issues**: ISS-002 (`auth.js`), ISS-004 (`app.js`), ISS-005 (`hackathonController.js`), ISS-010 (`middleware/auth.js`), ISS-015 (`users.js`/`auditLogs.js`).
- **Scope**: Remove `coordinator` from public `/auth/register`; remove public `/uploads` static mount; sanitize `fileName` with `path.basename`; load `isActive` & `assignedEvents` in `protect`; redact `newPassword` from `AuditLog`.
- **Regression Tests**: `supertest` coordinator signup rejection, path traversal 400 check, blocked-user 401 check.
- **Rollback**: Revert middleware/route commits.

