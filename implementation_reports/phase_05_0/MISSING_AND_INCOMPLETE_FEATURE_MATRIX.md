# Missing and Incomplete Feature Matrix
**Phase 05-0 — Functionality Maturity Classification**

Classification legend:
- `COMPLETE` — Existing implementation is supported by code and operational evidence.
- `PARTIAL` — Core functionality exists, but key controls, safeguards, or UI/API wiring are incomplete.
- `BROKEN` — Implementation exists but fails or produces wrong results.
- `UI ONLY` — Interface exists without complete backend functionality.
- `BACKEND ONLY` — Backend route/service exists without an admin UI.
- `MISSING` — Required capability is absent from both frontend and backend.
- `REDUNDANT` — Overlaps unnecessarily with another workflow.

---

## 1. Cross-Workspace Maturity Matrix

| Domain / Capability | Classification | Concrete Evidence (`lakshya-admin`) | Gap / Risk Summary | Priority |
|---|---|---|---|---|
| **Command Centre Dashboard** | `PARTIAL` | `admin/pages/Dashboard.jsx`, `routes/analytics.js`, `routes/eventSummary.js` | Missing edition scope, website publish status, pending alerts, recent activity; dead "Explorer" (`L370`) & "View audit logs" (`L457`) buttons; `<a href>` full reloads in Recon modal. | **P0** |
| **Admin AuditLog Viewer** | `BROKEN` | `middleware/auditLog.js` writes to `models/AuditLog.js`; `routes/auditLogs.js` queries `models/PaymentAuditLog.js` | `/audit-logs` displays Razorpay webhook logs (`PaymentAuditLog`), NOT admin actions (`DELETE_EVENT`, `FORCE_FULFILL_ORDER`, `BLOCK_USER`). `AuditLog` has **no viewer**. | **P0** |
| **Coordinator Participant Search** | `BROKEN` | `coordinator/pages/Participants.jsx:46, 58-63` | Typing in search refetches page 1 without passing `search` to `GET /api/registrations`, plus fires duplicate initial fetch on mount. | **P0** |
| **Team Consistency Service (02B.3)** | `MISSING` | `lakshya/server/src/services/teamConsistency.service.js` vs `lakshya-admin/server/src/models/Team.js`, `TeamMember.js`, `teamService.js`, `registrationService.js`, `hackathonService.js`, `orderService.js` | `lakshya-admin` lacks `confirmedMemberCount`, `inviteLock`, `inviteFence`, and `reconcileTeamCount`. `TeamMember.status` enums also diverge (`accepted` vs `confirmed`, `ISS-012`). | **P0** |
| **Festival Edition Model & Cloning** | `MISSING` | No `Edition` model or route in `lakshya-admin/server/src` | Events, registrations, orders, and CMS cannot be scoped by festival edition (`2026`, `2027`) or safely cloned without copying transactional records. | **P0** |
| **Website Studio & Dynamic CMS** | `MISSING` | `lakshya/client/src/components/{Hero,About,Timeline,Sponsorship,FAQs}.jsx`, `data/rules.json` | 18+ public content areas are hardcoded in `lakshya/client`. No `SiteConfig`, `Sponsor`, `FAQ`, `ScheduleItem`, or `ContentRevision` exists in `lakshya-admin`. | **P1** |
| **Media Library (Public / Private)** | `MISSING` | `server/src/app.js:86` removed `/uploads` static mount (`ISS-004`) | No `MediaAsset` model, upload/asset browser, usage tracking, or public/private separation. | **P1** |
| **Order Retry Fulfillment UI** | `BACKEND ONLY` | `routes/orders.js` (`POST /api/orders/:id/retry-fulfillment`) | Endpoint exists with `verifyAdminPassword` + `auditLog`, but `OrderDetail.jsx` only exposes `force-fulfill`. | **P1** |
| **Order Refund Execution** | `PARTIAL` | `routes/orders.js` (`PATCH /api/orders/:id/refund`), `services/orderService.js` | Backend only marks `order.status = 'refunded'` in MongoDB; **does not call Razorpay Refunds API**, and `OrderDetail.jsx` has no refund button. | **P1** |
| **Resend Ticket Email UI** | `BACKEND ONLY` | `routes/registrations.js` (`POST /api/registrations/:id/resend-email`) | Backend endpoint exists (`auditLog: RESEND_TICKET_EMAIL`), but `RegistrationDetail.jsx` has no button to trigger it. | **P1** |
| **Bulk Email Retry & Cancel UI** | `BACKEND ONLY` | `routes/mail.js` (`POST /jobs/:jobId/retry`, `POST /jobs/:jobId/cancel`, `GET /sender-identities`) | Backend supports retrying failed recipients and cancelling jobs, but `BulkEmailJobDetail.jsx` has no Retry/Cancel controls. | **P1** |
| **Issued Certificates List UI** | `BACKEND ONLY` | `routes/certificates.js` (`GET /api/certificates`) | Backend lists `IssuedCertificate` records, but `Certificates.jsx` has no tab/table to browse issued certificates. | **P1** |
| **Ticket Lookup / Manual Fallback** | `BACKEND ONLY` | `routes/tickets.js` (`GET /tickets/search/:ticketId`, `GET /tickets/event/:eventId`) | `QRScanner.jsx` has no manual ticket-ID search fallback when camera scanning fails or is slow. | **P1** |
| **User Edit & Deactivate UI** | `BACKEND ONLY` | `routes/users.js` (`PUT /api/users/:id`, `PATCH /api/users/:id/deactivate`), `routes/auth.js` (`POST /api/auth/register`) | Users can only be blocked/unblocked, password-reset, or deleted in `Users.jsx`; edit profile/role, soft-deactivate, and admin registration have no UI. | **P1** |
| **Event Editor Safeguards** | `PARTIAL` | `admin/pages/EventForm.jsx`, `services/eventService.js` | Missing post-registration price/capacity/team-size edit warnings, schedule/rounds fields, rulebook/media picker, and initial `GET /events/:id` loading state. | **P1** |
| **Event Insights vs Dashboard** | `REDUNDANT` (Partial) | `admin/pages/EventInsights.jsx` (`GET /admin/event-insights`) vs `Dashboard.jsx` | Overlaps with Dashboard unit/participant summary; should be consolidated as a deep-dive tab inside Analytics. | **P2** |
| **Per-Event Revenue API** | `BACKEND ONLY` | `routes/analytics.js` (`GET /api/analytics/events`) | Returns per-event `participantCount`, `alumniCount`, `priorityAlumniCount`, `totalRevenue` — not consumed anywhere in `client/`. | **P2** |
| **Attendance Toggle Audit** | `PARTIAL` | `routes/attendance.js` (`PATCH /attendance/ticket/:ticketId`) | Missing `readOnlyAdmin` and `auditLog` middleware on manual attendance state changes. | **P1** |
| **Alumni Priority Audit & Auth** | `PARTIAL` | `routes/alumni.routes.js` (`PATCH /:id/priority`), `AlumniManagementPage.jsx:166` | Backend lacks `readOnlyAdmin`/`auditLog`; frontend export uses raw `fetch` bypassing `api.js` 401 token refresh. | **P2** |

---

## 2. Carry-Forward Engineering Requirements (from Phase 02B.4)

| Issue ID | Description | Status in Phase 05-0 | Target Resolution Phase |
|---|---|---|---|
| `ISS-006` | Event JSON vs MongoDB consolidation (`lakshya/client` static vs `/events`) | **OPEN** — mapped in Website Studio & Festival Manager gap | Phase 05B (Edition + Event Authority) |
| `ISS-012` | Cross-repo shared schema package (`Team`, `TeamMember`, `Ticket`, `Registration`) | **OPEN** — `teamConsistency.service.js` absent in `lakshya-admin` | Phase 05A (P0 Data Integrity) |
| `ISS-013` | `CheckoutPage` double-click payment selection (`lakshya/client`) | **OPEN** — public repo carry-forward | Public Stabilization / Phase 05C |
| `ISS-014` | `Step5EmailDelivery.jsx` empty CSS module classes (`lakshya-admin/client`) | **OPEN** — replace with Titanium & Ice classes | Phase 05B/05C |
| `ISS-016` | `lakshya/client` 75 `no-unused-vars` ESLint errors | **OPEN** — public repo carry-forward | Public Stabilization |

