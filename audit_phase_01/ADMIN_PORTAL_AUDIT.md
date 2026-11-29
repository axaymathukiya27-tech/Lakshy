# Admin Portal Audit (A04)

Inspected `d:\Lakshya\lakshya-admin\client` (read-only) and cross-checked with `d:\Lakshya\lakshya-admin\server`.

## 1. Status Classification Summary
- **Verified working (with minor edge cases)**: `EventInsights.jsx`, `AccommodationPage` (public), `CertificateValidator.jsx` (when same-origin).
- **Partially working**: `Dashboard.jsx`, `Events.jsx`, `EventForm.jsx`, `Coordinators.jsx`, `CoordinatorForm.jsx`, `Users.jsx`, `UserDetail.jsx`, `AlumniManagementPage.jsx`, `Registrations.jsx`, `TeamsList.jsx`, `TicketsList.jsx`, `Payments.jsx`, `OrdersList.jsx`, `OrderDetail.jsx`, `Referrals.jsx`, `BulkEmail.jsx`, `BulkEmailJobs.jsx`, `BulkEmailJobDetail.jsx`, `Certificates.jsx`, `AuditLogs.jsx`, `Export.jsx`, `HackathonImport.jsx`.
- **Broken**:
  - `RegistrationDetail.jsx` (`line 70`): Calls `PATCH /registrations/:id/status` which **does not exist** on the backend (404).
  - `CertificateValidator.jsx` (`line 5`): Reads `VITE_API_BASE_URL` instead of `VITE_API_URL`, breaking cross-origin production verification.
  - `Step5EmailDelivery.jsx`: References 12 empty CSS module classes from `Step5EmailDelivery.module.css`, leaving delivery status/retry UI unstyled.

## 2. Key Module Findings
- **Auth & API (`AuthContext.jsx`, `api.js`, `Login.jsx`)**: `api.js:39,53` calls `localStorage.clear()` on 401/refresh failure, wiping `cert_send_checkpoint`; no refresh-token concurrency lock; `selectedRole` in `localStorage` not cross-checked against `/auth/me`.
- **Dashboard (`Dashboard.jsx`)**: Hardcoded fake `+12.4%` Growth Indicator (`line 347`); dead `"Explorer"` (`line 370`) and `"View audit logs"` (`line 457`) buttons; `<a href="/orders/...">` causes full page reloads.
- **Events (`Events.jsx`, `EventForm.jsx`)**: `Events.jsx:242` links to `/registrations?eventId=...` which `Registrations.jsx` ignores; `EventForm.jsx:22` `.slice(0, 16)` shifts UTC dates; `EventForm` lacks `pricingConfig`, `extraFields`, `isFlagship`, `rulebookUrl`.
- **Users & Coordinators (`Users.jsx`, `Coordinators.jsx`)**: `Users.jsx:199` has mojibake `'ΓÇö'`; `Users.jsx:220` has oversized `Delete Account` button; `Coordinators.jsx:39` hardcodes `limit: 100` with no pagination.
- **Registrations, Teams, Tickets (`Registrations.jsx`, `RegistrationDetail.jsx`, `TeamsList.jsx`, `TicketsList.jsx`)**: `TeamsList.jsx` and `TicketsList.jsx` expose `superadmin`-only (`readOnlyAdmin`) actions to regular `admin`s; `TicketsList.jsx:80` uses `window.confirm()`; `TicketsList.jsx` Team View lacks pagination; `TeamsList` & `TicketsList` lack empty states.
- **Payments & Orders (`Payments.jsx`, `OrdersList.jsx`, `OrderDetail.jsx`)**: `Payments.jsx:215` crashes if `userId.name` is `""`; `OrderDetail.jsx` does not expose backend `retry-fulfillment` or `refund` endpoints.
- **Bulk Email & Audit Logs (`BulkEmailJobs.jsx`, `BulkEmailJobDetail.jsx`, `AuditLogs.jsx`)**: `AuditLogs.jsx` only queries `PaymentAuditLog`, not admin `AuditLog`; `BulkEmailJobDetail.jsx:65` spins forever if `!job`.
- **Hackathon (`HackathonImport.jsx`)**: Stray password banner rendered outside wrapper (`lines 1124-1134`); `handleAction` doesn't refresh `fetchStats()`; fires 2 redundant `limit=1` requests on every filter change.

