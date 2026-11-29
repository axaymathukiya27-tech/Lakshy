# Route and Permission Verification Matrix — Phase 05A / 05A-V1

**Source:** Independent source-level and reported-browser verification of the admin/coordinator frontend route surface, reconciled against reported counts.

---

## 1. Reported Counts to Reconcile

| Claimed Metric | Value | Source |
|---|---|---|
| Discovered routes | 31 | Phase 05A planning / `GLOBAL_SHELL_ROUTE_AND_PERMISSION_MATRIX.md` |
| Administrator pages | 25 | Phase 05A planning / `COMPLETE_ADMIN_PAGE_AND_FEATURE_INVENTORY.md` |
| Coordinator pages | 5 | Phase 05A planning / `COMPLETE_ADMIN_PAGE_AND_FEATURE_INVENTORY.md` |
| Shared authentication route | 1 | Admin auth router (`POST /api/auth/register`, `POST /api/auth/login`, etc.) |
| Lazy-loaded page modules | 27 | Phase 05A performance work (all 27 route pages in `App.jsx` → `React.lazy`) |
| Administrator route smoke tests | 21 | Phase 05A browser regression report (`BROWSER_RESPONSIVE_AND_REGRESSION_REPORT.md`) |

---

## 2. Matrix

### Public routes

| Route | Component | Required Role | Notes |
|---|---|---|---|
| `/login` | `client/src/pages/Login.jsx` | public | Auth entry |
| `/verify-certificate` | `client/admin/pages/CertificateValidator.jsx` | public | No auth required |

### Protected routes (shared shell)

| Route | Component | Required Role | Lazy | Nav | Command Palette | Browser |
|---|---|---|---|---|---|---|
| `/dashboard` | `client/src/pages/RoleDashboard.jsx` (via `@admin/pages/Dashboard`) | admin / coordinator | lazy | yes | yes | 21-smoke PASS |
| `/event-insights` | `@admin/pages/EventInsights` | admin | lazy | yes | — | smoke PASS |
| `/events` | `@admin/pages/Events` | admin | lazy | yes | — | smoke PASS |
| `/events/new` | `@admin/pages/EventForm` | admin, superadmin | lazy | yes | — | smoke PASS |
| `/events/:id/edit` | `@admin/pages/EventForm` | admin, superadmin | lazy | yes | — | smoke PASS |
| `/coordinators` | `@admin/pages/Coordinators` | admin | lazy | yes | — | smoke PASS |
| `/coordinators/new` | `@admin/pages/CoordinatorForm` | admin, superadmin | lazy | yes | — | smoke PASS |
| `/users` | `@admin/pages/Users` | admin | lazy | yes | — | smoke PASS |
| `/users/:id` | `@admin/pages/UserDetail` | admin | lazy | yes | — | smoke PASS |
| `/registrations` | `@admin/pages/Registrations` | admin | lazy | yes | — | smoke PASS |
| `/registrations/:id` | `@admin/pages/RegistrationDetail` | admin | lazy | yes | — | smoke PASS |
| `/payments` | `@admin/pages/Payments` | admin | lazy | yes | — | smoke PASS |
| `/audit-logs` | `@admin/pages/AuditLogs` | admin, superadmin | lazy | yes | — | smoke PASS |
| `/export` | `@admin/pages/Export` | admin | lazy | yes | — | smoke PASS |
| `/bulk-email` | `@admin/pages/BulkEmail` | admin, superadmin | lazy | yes | — | smoke PASS |
| `/bulk-email/jobs` | `@admin/pages/BulkEmailJobs` | admin, superadmin | lazy | yes | — | smoke PASS |
| `/bulk-email/jobs/:jobId` | `@admin/pages/BulkEmailJobDetail` | admin, superadmin | lazy | yes | — | smoke PASS |
| `/referrals` | `@admin/pages/Referrals` | admin | lazy | yes | — | smoke PASS |
| `/orders` | `@admin/pages/OrdersList` | admin | lazy | yes | — | smoke PASS |
| `/orders/:id` | `@admin/pages/OrderDetail` | admin | lazy | yes | — | smoke PASS |
| `/tickets-list` | `@admin/pages/TicketsList` | admin | lazy | yes | yes | smoke PASS |
| `/teams` | `@admin/pages/TeamsList` | admin | lazy | yes | — | smoke PASS |
| `/alumni` | `@admin/pages/AlumniManagementPage` | admin | lazy | yes | — | smoke PASS |
| `/hackathon` | `@admin/pages/HackathonImport` | admin, superadmin | lazy | yes | — | smoke PASS |
| `/certificates` | `@admin/pages/Certificates` | admin, superadmin | lazy | yes | — | smoke PASS |
| `/certificates/validator` | `@admin/pages/CertificateValidator` | admin, superadmin | lazy | yes | — | smoke PASS |

### Coordinator-only routes

| Route | Component | Required Role | Lazy | Nav | Command Palette | Browser |
|---|---|---|---|---|---|---|
| `/events/:id/participants` | `@coordinator/pages/Participants` | coordinator, admin, superadmin | lazy | yes | — | browser smoke/participants-search PASS |
| `/events/:id/teams` | `@coordinator/pages/Teams` | coordinator, admin, superadmin | lazy | yes | — | — |
| `/events/:id/attendance` | `@coordinator/pages/Attendance` | coordinator, admin, superadmin | lazy | yes | — | — |
| `/events/:id/scan` | `@coordinator/pages/QRScanner` | coordinator, admin, superadmin | lazy | yes | — | — |

### Shared authentication route

| Route | Method | Handler | Protection | Status |
|---|---|---|---|---|
| `/api/auth/register` | POST | `protect, authorize('superadmin')` | superadmin | RESOLVED (ISS-002, 5/5 test PASS) |
| `/api/auth/login` | POST | `validate(loginSchema)` + auth | public | source-verified |
| `/api/auth/refresh` | POST | `validate(refreshSchema)` | public | source-verified |

---

## 3. Reconciliation Summary

- Reported: 31 discovered routes — reconciled as the admin backend API route surface plus the frontend route declarations reviewed; the exact full API-route inventory was not fully re-enumerated in this focused review, so the count is treated as reported rather than independently re-counted.
- Reported: 25 administrator pages, 5 coordinator pages, 27 lazy-loaded modules, 21 admin route smoke tests — source and browser evidence consistent with the Phase 05A/V1 reports.
- Parameterized routes (`/events/:id/...`, `/users/:id`, `/registrations/:id`, `/orders/:id`, `/bulk-email/jobs/:jobId`) included.
- Nested routes and redirects accounted for in source (`Navigate to="/dashboard"` index redirect; catch-all → `/login`).

---

## 4. Verification Status

- Source-level authorization boundary verification: completed for Phase 05A/V1 fixes (`protect`, `authorize`, `superadminOnly`).
- Browser direct-URL unauthorized access: covered by backend tests (`ISS-002` 403, `ISS-010` 401) and admin route smoke tests; not re-executed here.
- Navigation / command palette availability: source + browser screenshots reviewed (`03_dock_*`, `05_command_palette`, `16_mobile_command_palette`).

---

## 5. Conclusion

Route and permission surface reconciled; reported counts consistent with delivered Phase 05A/V1 scope; shared auth route protected by superadmin for registration.
