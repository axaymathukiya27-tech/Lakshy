# Consolidated Master Issue Register

Preserves all Phase 01 issue IDs (`ISS-001` through `ISS-015`) and adds `ISS-016` (ESLint errors/warnings).

| ID | Module | Severity | Status | Phase |
|---|---|---|---|---|
| **ISS-001** | `lakshya/server` (`coreMembers.routes.js`) | Critical | Confirmed | Phase 02A |
| **ISS-002** | `lakshya-admin/server` (`auth.js`, `auth.validation.js`) | Critical | Confirmed | Phase 02A |
| **ISS-003** | `lakshya/server` (`registrations.controller.js`) | Critical | Confirmed | Phase 02A |
| **ISS-004** | `lakshya-admin/server` (`app.js` `/uploads`) | Critical | Confirmed | Phase 02A |
| **ISS-005** | `lakshya-admin/server` (`hackathonController.js`) | Critical | Confirmed | Phase 02A |
| **ISS-006** | `lakshya` + `lakshya-admin` (`events.json` split-brain) | Critical | Confirmed | Phase 03 |
| **ISS-007** | `lakshya/client` (`Timeline.jsx` `Globe` crash) | Critical | Confirmed | Phase 02B |
| **ISS-008** | `lakshya-admin/client` (`RegistrationDetail.jsx` 404) | High | Confirmed | Phase 02B |
| **ISS-009** | `lakshya-admin/client` (`CertificateValidator.jsx` env) | High | Confirmed | Phase 02B |
| **ISS-010** | `lakshya-admin/server` (`middleware/auth.js`) | High | Confirmed | Phase 02A |
| **ISS-011** | `lakshya/server` (`alumni.routes.js`) | High | Confirmed | Phase 02A |
| **ISS-012** | `lakshya` + `lakshya-admin` (Schema drift) | High | Confirmed | Phase 03 |
| **ISS-013** | `lakshya/client` (`CheckoutPage` double-click) | Medium | Confirmed | Phase 02B |
| **ISS-014** | `lakshya-admin/client` (`Step5EmailDelivery.jsx`) | Medium | Confirmed | Phase 02B |
| **ISS-015** | `lakshya-admin/server` (`AuditLog` password leak) | High | Confirmed | Phase 02A |
| **ISS-016** | `lakshya/client` (ESLint `no-unused-vars` & hooks) | Low | Confirmed | Phase 02B |

