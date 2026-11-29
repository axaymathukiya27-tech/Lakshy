# Verified Security Findings (B02)

All 5 critical security findings from Phase 01 were independently verified against the source code:

| ID | Finding | Exact Location | Status | Corrected Severity | Safe Remediation |
|---|---|---|---|---|---|
| **ISS-001** | Unauthenticated `coreMembers` mutations & unbounded `multer.memoryStorage()` | `lakshya/server/src/routes/coreMembers.routes.js:12-18` | **Confirmed** | **Critical** | Add `authenticate`, `requireAdmin`, 2MB `fileSize` limit & `.xlsx`/`.csv` `fileFilter` |
| **ISS-002** | Public `POST /api/auth/register` allows self-registration as `coordinator` | `lakshya-admin/server/src/routes/auth.js:9`, `auth.validation.js:16` | **Confirmed** | **Critical** | Remove public `coordinator` signup; restrict creation to `superadmin` |
| **ISS-003** | `soloRegister`/`teamRegister` confirm paid events without checking `subtotal === 0` | `lakshya/server/src/controllers/registrations.controller.js:24-201` | **Confirmed** | **Critical** | Reject `pricingSnapshot.subtotal > 0` with `402/400` or deprecate in favor of `/checkout/*` |
| **ISS-004** | `express.static('uploads')` publicly serves hackathon PII spreadsheets | `lakshya-admin/server/src/app.js:86` | **Confirmed** | **Critical** | Remove public `/uploads` static mount; serve via authenticated route or delete temp files |
| **ISS-005** | Path traversal in hackathon import (`fileName` joined without `path.basename`) | `lakshya-admin/server/src/controllers/hackathonController.js:48-58` | **Confirmed** | **Critical** | Sanitize with `path.basename(fileName)` and verify resolved path is inside `uploads/hackathon` |

## Urgent Production Containment
If either `lakshya/server` or `lakshya-admin/server` is currently deployed to production, **urgent containment is required** for ISS-001, ISS-002, ISS-003, and ISS-004 (at minimum: disable `/api/auth/register` coordinator role, gate `/api/core-members` writes, block paid `soloRegister`/`teamRegister`, and disable `/uploads` static serving).

