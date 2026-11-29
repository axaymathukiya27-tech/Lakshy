# Security Remediation Report (Phase 02A.1)

## 1. ISS-001: Unauthenticated `coreMembers` Mutations
- **File**: `d:\Lakshya\lakshya\server\src\routes\coreMembers.routes.js`
- **Before**: `POST /import`, `PUT /:id`, `DELETE /:id` had zero auth/role checks and unbounded `multer.memoryStorage()`.
- **After**: Protected with `authenticate, requireAdmin`; added 2 MB `fileSize` limit and `.xlsx/.xls/.csv` `fileFilter`. Public `GET /` and `GET /team/:team` preserved.

## 2. ISS-011: Broken Admin Check on Alumni Submissions
- **File**: `d:\Lakshya\lakshya\server\src\routes\alumni.routes.js`
- **Before**: `GET /api/alumni/submissions` only checked `authenticate` (any participant could read alumni PII).
- **After**: Protected with `authenticate, requireAdmin`.

## 3. ISS-003: Paid Event Registration Bypass
- **File**: `d:\Lakshya\lakshya\server\src\controllers\registrations.controller.js`
- **Before**: `soloRegister` and `teamRegister` computed `pricingSnapshot` but never checked `subtotal > 0`, confirming paid events for free.
- **After**: Both `soloRegister` and `teamRegister` reject `pricingSnapshot.subtotal > 0` with HTTP `402` (`Paid event registration requires checkout payment`), while preserving free (`subtotal === 0`) and valid zero-payable registrations.

