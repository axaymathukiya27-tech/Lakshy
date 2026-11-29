# Findings Closeout Matrix (F-001 through F-010)
**Phase 05A-R1-CLOSE — Targeted Independent Review Finding Closeout**
**Workspace**: `D:\Lakshya\lakshya-admin` (`feature/titanium-ice-admin-redesign`)

---

| ID | Severity | Finding Summary | Resolution Status | Blocking Status | Concrete Evidence |
|---|---|---|---|---|---|
| **F-001** | **P1** | Missing `AppError` import in `hackathonController.js` caused path traversal to return `500` instead of `400` | **RESOLVED** | Non-blocking (Closed) | `server/src/controllers/hackathonController.js:4` (`const AppError = require('../middleware/AppError');`); `npm test` `ISS-005` -> `400` (`phase02a2AdminSecurity.test.js`). Documented as a pre-closeout source correction made during Phase 02A.2/05A-R1. |
| **F-002** | **P1** | `/api/audit-logs` queried `PaymentAuditLog` instead of `AuditLog` | **RESOLVED** | Non-blocking (Closed) | `server/src/routes/auditLogs.js` (`source=admin` default + `/payments` preserved); `05A-AUDIT-1` PASS (`npm test` 7/7); `09_audit_logs.png` PASS. |
| **F-003** | **P1** | Coordinator participant search omitted `search` param, double-fetched, and lacked team-search scoping | **RESOLVED** | Non-blocking (Closed) | `client/coordinator/pages/Participants.jsx` + `server/src/services/registrationService.js`; `05A-COORD-1` PASS (`npm test` 7/7); `16_coordinator_participants.png` PASS. |
| **F-004** | **P2** | Ticket destructive confirmation screenshot (`07_confirmation_dialog.png`) did not show open dialog | **RESOLVED** | Non-blocking (Closed) | Fixed `TicketsList.jsx` delete button `title="Delete Ticket"` + `aria-label="Delete Ticket"`, enriched dialog with ticket ID & owner (`TKT-SYN-002 (Diya Synthetic)`), added `deleting` duplicate-submit guard. Verified open dialog, `Escape`, `Cancel` (0 DELETE calls), confirm (`200` + removal), and `500` error toast (`02_ticket_delete_dialog_open.png`, `03_ticket_deleted_success.png`, `04_ticket_delete_error_feedback.png`). |
| **F-005** | **P2** | Trailing whitespace in `Certificates.jsx`, `Coordinators.jsx`, `TeamsList.jsx` | **RESOLVED** | Non-blocking (Closed) | Trimmed trailing whitespace on the 5 flagged lines; `git -C D:\Lakshya\lakshya-admin diff --check` exited `0` (0 whitespace errors). |
| **F-006** | **P2** | Corrupted institution placeholder characters (`ΓÇö`) in User Management | **RESOLVED** | Non-blocking (Closed) | Root-cause verified via `git show HEAD:client/admin/pages/Users.jsx`: pre-existing CP437 mojibake of UTF-8 `—` at `Users.jsx:199` (NOT introduced by `migrate_legacy_styles.mjs`). Restored UTF-8 `—`; zero other mojibake found across `client/`; verified in `01_users_encoding_fixed.png`. |
| **F-007** | **P3** | Visual refinements: adaptive spatial background, mobile nav consolidation, remaining legacy accents, date-input contrast | **DEFERRED** | Non-blocking | Registered for **Phase 05B** (Adaptive Spatial Environment & Command Centre). |
| **F-008** | **P3** | Dashboard metric definitions & live-update labels | **DEFERRED** | Non-blocking | Registered for **Phase 05B** (Authoritative Metric Dictionary). |
| **F-009** | **P2** | Performance: initial entry JS reduction (`1,990.69 kB` -> `279.55 kB`; gzip `585.24 kB` -> `88.07 kB`) | **VERIFIED** | Non-blocking (Closed) | Verified in `vite build` (`dist/assets/index-CrRtDl7O.js` `279.55 kB` / `88.07 kB` gzip, `0` chunk warnings). |
| **F-010** | **P3** | Public backend Jest run used `--forceExit` (open handles not eliminated) | **LIMITATION RECORDED** | Non-blocking | Public repo `D:\Lakshya\lakshya` untouched per Phase 05A-R1-CLOSE scope restrictions; registered as carry-forward verification item. |

