# Festival Operations & Efficiency Audit (A08)

## 1. Current Operational Capabilities vs Gaps

| Operational Area | Existing Capability | Operational Gaps & Manual Workarounds |
|---|---|---|
| **Events (Create/Edit/Duplicate/Bulk)** | Superadmin CRUD + toggle open/closed in MongoDB (`EventForm.jsx`) | **Split-brain**: Public site reads `events.json`, not MongoDB. No event duplication, no bulk updates, no `pricingConfig`/`extraFields`/`rulebookUrl` UI. |
| **Registrations** | List, filter, cancel, cascade delete, manual check-in | `RegistrationDetail` status buttons call non-existent `PATCH /:id/status`; `resendTicketEmail` only writes an `AuditLog` without sending email; no on-spot admin registration UI. |
| **Teams** | List, inspect members, remove non-leader, cancel team | `cancelTeamRegistration` uses `findOne` (only cancels 1 member); no add-member, rename, or leader-transfer UI. |
| **Participants / Users** | List, search, detail view, edit, block/unblock, reset password, delete | No bulk user actions or role-change UI. |
| **Payments & Refunds** | Orders/Transactions views, `force-fulfill` override, `retry-fulfillment` & `markRefunded` APIs | `markRefunded` doesn't call Razorpay Refund API or cancel tickets, and has no UI button; `reconcile/report` has no dedicated UI page; `Payments.jsx` reads `Transaction` but verifies `Payment`. |
| **Attendance & QR Verification** | Coordinator `QRScanner.jsx`, `Attendance.jsx`, `Teams.jsx` | `toggleTicketStatus` doesn't sync `Registration.checkedIn`; coordinator event-scoping broken by `protect` middleware. |
| **Certificates** | 5-step client-side canvas/jsPDF + Resend delivery + `/verify-certificate` | Runs heavy PDF/hashing in browser; `CertificateValidator` broken cross-origin (`VITE_API_BASE_URL`); `Step5EmailDelivery` UI unstyled; no revocation. |
| **Announcements & Comms** | Superadmin `BulkEmail` (Resend worker, 8 templates, CSV/XLSX) | `sesMailService.js` unwired; no public website announcements banner/feed. |
| **Sponsors & Rulebooks** | None in admin | 100% hardcoded in `Sponsorship.jsx` and `rules.json`, requiring developer commits. |
| **Future Editions** | None | Hardcoded `2026` / `2K26` across UI, emails, QR, and `events.json`; no `edition` field or rollover tools. |

