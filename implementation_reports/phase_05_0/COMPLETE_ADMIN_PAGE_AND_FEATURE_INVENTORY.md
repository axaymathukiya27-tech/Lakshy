# Complete Admin Page and Feature Inventory
**Phase 05-0 — Read-Only Product Gap Analysis & Implementation Planning**
**Target Repository**: `D:\Lakshya\lakshya-admin` (Client + Server)
**Reference Prototype**: `D:\Lakshya\lakshya-admin-prototype` (Unchanged)

---

## 1. Repository & Baseline Preservation

### 1.1 Git State (Observed Read-Only)
| Repository | Active Branch | Latest Commits | Modified / Untracked Files |
|---|---|---|---|
| `D:\Lakshya\lakshya-admin` | `fix/phase-02a2-admin-backend-security` | `c20446d` (`feat: implement email delivery system...`), `97c69f8`, `136dea1` | **Modified**: `client/admin/pages/CertificateValidator.jsx`, `client/admin/pages/RegistrationDetail.jsx`, `client/package-lock.json`, `server/package-lock.json`, `server/package.json`, `server/src/app.js`, `server/src/controllers/hackathonController.js`, `server/src/middleware/auditLog.js`, `server/src/middleware/auth.js`, `server/src/routes/auth.js`, `server/src/services/attendanceService.js`. **Untracked**: `server/src/tests/` |
| `D:\Lakshya\lakshya` | `fix/phase-02a1-public-backend-security` | `e385f59` (`feat: implement interactive event discovery...`), `1fd2498`, `a4551f3` | **Modified**: `client/package-lock.json`, `client/src/components/Timeline.jsx`, `server/package-lock.json`, `server/src/controllers/{coreMember,registrations,teams}.controller.js`, `server/src/models/{ReferralMapping,Team,Ticket}.js`, `server/src/routes/{alumni,coreMembers}.routes.js`, `server/src/services/ticketService.js`. **Untracked**: `server/src/services/teamConsistency.service.js`, `server/src/tests/` |

### 1.2 Safest Future Branch / Worktree Strategy
- **Do not** discard, stash, or reset the uncommitted Phase 02A/02B security & test files currently in `fix/phase-02a2-admin-backend-security` and `fix/phase-02a1-public-backend-security`.
- Before Phase 05A begins, create a dedicated integration commit (or snapshot tag) on the current branches once approved by the user, then branch `feat/phase-05a-foundation-and-shell` from `fix/phase-02a2-admin-backend-security` (or use `git worktree add ../lakshya-admin-p5a -b feat/phase-05a-foundation-and-shell`) so production stabilization stays cleanly isolated from Phase 05 transformation waves.

### 1.3 Baseline Configuration & Test Infrastructure
- **Admin Frontend (`lakshya-admin/client`)**: React `18.3.1`, Vite `5.3.1`, Tailwind CSS `3.4.4`, `react-router-dom` `6.23.1`, `axios` `1.7.2`, `chart.js` `4.4.3`, `html5-qrcode` `2.3.8`, `jspdf` `4.2.1`, `jszip` `3.10.1`, `pdfjs-dist` `5.6.205`, `xlsx` `0.18.5`, `react-icons` `5.2.1`, `react-hot-toast` `2.4.1`. Aliases `@admin` (`admin/`) and `@coordinator` (`coordinator/`) in `vite.config.js`.
- **Admin Backend (`lakshya-admin/server`)**: Express `app.js` with `helmet`, `cors`, `express-rate-limit` (`authLimiter`, `exportLimiter`), `X-Request-Id`, `protect`, `authorize`, `readOnlyAdmin`, `verifyAdminPassword`, `auditLog`, and centralized `errorHandler`. Isolated MongoDB test infrastructure in `server/src/tests/helpers/isolatedMongo.js` (5/5 baseline tests passing in Phase 02B.4).

---

## 2. Complete Page, Route, Dialog & Tab Inventory

Summary counts discovered in `D:\Lakshya\lakshya-admin\client\src\App.jsx`:
- **31 Route Entries** (`2` public, `1` shared `/dashboard` role-switch, `23` admin routes, `4` coordinator routes, `1` catch-all `*`) yielding **30 distinct page components** (`25` admin pages including both `RoleDashboard` targets + `5` coordinator pages + `1` shared `Login`).
- **20 Visible Sidebar Links** in `admin/components/Sidebar.jsx` (`13` all-admin + `7` superadmin-only). Detail/create/edit routes (`/events/new`, `/events/:id/edit`, `/coordinators/new`, `/users/:id`, `/registrations/:id`, `/orders/:id`, `/bulk-email/jobs/:jobId`) are accessible only via in-page links.

### 2.1 Public, Auth & Shared Routes

#### 1. Login (`/login`)
- **Route**: `/login` | **Source**: `client/src/pages/Login.jsx`
- **Purpose**: Role-matrix sign-in (`admin` / `coordinator`).
- **Current Functionality & API**: Calls `POST /api/auth/login` via `AuthContext.login()`, stores `accessToken`/`refreshToken`, redirects to `/dashboard`.
- **Actions & Permissions**: Role card selection, email/password submit; public route.
- **Limitations & Missing**: No password-reset/forgot-password flow; legacy Tailwind styling (`slate-950` + `indigo-500`).
- **Proposed Layout & Workflow**: Titanium & Ice centered smoked-glass auth card; preserve `POST /api/auth/login` and role validation.
- **Backend Changes**: None required for Phase 05A. | **Workspace**: Auth | **Priority**: P1 | **Acceptance Criteria**: Valid credentials log in and route to Titanium Command Centre; invalid credentials display normalized error toast.

#### 2. Public Certificate Validator (`/verify-certificate`, `/certificates/validator`)
- **Route**: `/verify-certificate` (public) & `/certificates/validator` (superadmin sidebar) | **Source**: `client/admin/pages/CertificateValidator.jsx`
- **Purpose**: Verify PDF certificate SHA-256 hash embedded in PDF `Keywords` metadata.
- **Current Functionality & API**: Extracts hash via `pdfjs-dist`, calls `axios.get('/api/certificates/verify/:hash')` (bypassing auth interceptor on public route).
- **Actions & Permissions**: Drag-and-drop PDF upload; public on `/verify-certificate`, `superadmin` on `/certificates/validator`.
- **Limitations & Missing**: No batch verification; no shareable verification link by hash query param.
- **Proposed Layout & Workflow**: Preserve public standalone shell on `/verify-certificate`; render inside Operations Centre on `/certificates/validator`.
- **Backend Changes**: Optional `GET /api/certificates` list UI integration. | **Workspace**: Operations Centre | **Priority**: P2 | **Acceptance Criteria**: Public and superadmin routes verify authentic vs tampered PDFs with clear status feedback.

#### 3. Role Dashboard Switch (`/dashboard`)
- **Route**: `/dashboard` | **Source**: `client/src/pages/RoleDashboard.jsx`
- **Purpose**: Dispatches `@admin/pages/Dashboard` (`selectedRole === 'admin'`) or `@coordinator/pages/Dashboard` (`selectedRole === 'coordinator'`).
- **Limitations**: Uses `localStorage` `selectedRole` rather than unified workspace capability checks.
- **Workspace**: Command Centre | **Priority**: P0 | **Acceptance Criteria**: Renders Titanium Command Centre for admins/superadmins and Coordinator Home for coordinators.

---

### 2.2 Admin Pages (`client/admin/pages/*`)

#### 4. Admin Dashboard (`/dashboard`)
- **Route**: `/dashboard` | **Source**: `client/admin/pages/Dashboard.jsx` (683 lines)
- **Purpose**: Operational KPIs, trends, institution breakdown, and order reconciliation modal.
- **API**: `GET /events?limit=200`, `GET /admin/event-summary`, `GET /analytics/dashboard`, `GET /orders/reconcile/report?limit=50` (modal).
- **Actions & Permissions**: Filter by `eventId`/`dateFrom`/`dateTo`; open Reconciliation Report modal (`superadmin` only); `canViewPaymentFailures` gates failed/pending transaction cards.
- **Limitations & Missing**: No edition selector, no website publishing status, no pending operational alerts, no recent activity feed; **"Explorer" (`L370`) and "View audit logs" (`L457`) buttons have no click handlers**; Recon modal links use `<a href>` causing full page reload; two separate `useEffect`s fire `fetchStats` and `fetchEventSummary` independently.
- **Proposed Layout & Workflow**: Six-panel Titanium & Ice Command Centre (Festival Overview hero + Registration Intelligence + Revenue Overview + Event Performance + Website Status + Recent Registrations) + working Recon drawer and `<Link>` navigation.
- **Backend Changes**: Unified dashboard summary endpoint (or enriched `/analytics/dashboard`) + `editionId` scoping + `SiteConfig` publish status summary.
- **Workspace**: Command Centre | **Priority**: P0 | **Acceptance Criteria**: All 6 panels render real API metrics with zero dead buttons and single-pass loading.

#### 5. Event Insights (`/event-insights`)
- **Route**: `/event-insights` | **Source**: `client/admin/pages/EventInsights.jsx` (330 lines)
- **Purpose**: Cross-event unit vs participant comparison charts and summary table.
- **API**: `GET /admin/event-insights`.
- **Actions & Permissions**: Manual refresh; `admin` (`superadmin` sees pending/failed tx counts).
- **Limitations & Missing**: No search/filter/sort/export; overlaps with Analytics/Dashboard.
- **Proposed Layout & Workflow**: Fold into Analytics workspace or link directly from Command Centre Event Performance panel.
- **Backend Changes**: Add `editionId` filter when Edition model lands. | **Workspace**: Analytics | **Priority**: P2 | **Acceptance Criteria**: Displays accurate unit/participant breakdown with export and edition filtering.

#### 6. Events List (`/events`)
- **Route**: `/events` | **Source**: `client/admin/pages/Events.jsx` (323 lines)
- **Purpose**: List, search, expand, toggle registration open/closed, and delete events.
- **API**: `GET /events`, `DELETE /events/:id`, `PATCH /events/:id/toggle-registration`.
- **Actions & Permissions**: Create (`/events/new`), Edit (`/events/:id/edit`), Toggle registration, Delete (`superadmin` only via `ConfirmWithPassword`), View Registrations.
- **Limitations & Missing**: Un-debounced search; category dropdown populated only from current page items (`L56`); inline custom pagination; no duplicate/clone, no bulk actions, no schedule/venue/CMS status, no edition scoping.
- **Proposed Layout & Workflow**: Titanium table/cards in Festival Manager with debounced search, server-derived category list, quick capacity/status toggles, and inline slide-over preview.
- **Backend Changes**: Edition scoping, event duplication endpoint, rulebook/media linkage, post-registration edit safeguards.
- **Workspace**: Festival Manager | **Priority**: P1 | **Acceptance Criteria**: Debounced search, full category filter, safe post-registration warnings, and zero duplicate pagination code.

#### 7. Event Form (`/events/new`, `/events/:id/edit`)
- **Route**: `/events/new`, `/events/:id/edit` | **Source**: `client/admin/pages/EventForm.jsx` (186 lines)
- **Purpose**: Create or edit event metadata, pricing, team size, and status.
- **API**: `GET /events/:id`, `POST /events`, `PUT /events/:id`.
- **Actions & Permissions**: Submit with `ConfirmWithPassword`; `superadmin` only.
- **Limitations & Missing**: No loading/error state on initial `GET /events/:id`; no schedule/rounds editor, no rulebook/media picker, no coordinator assignment inline, no guard warning when changing fee/team-size on events with existing registrations.
- **Proposed Layout & Workflow**: Sectioned Titanium editor (Basics, Pricing & Capacity, Team Rules, Schedule & Venue, Media & Rulebook, Publishing) with contextual validation.
- **Backend Changes**: Immutable registration/order snapshot verification + price-change warning flag.
- **Workspace**: Festival Manager | **Priority**: P1 | **Acceptance Criteria**: Loading/error states handled; editing fee/capacity on live events displays warning and preserves historical snapshots.

#### 8. Coordinators (`/coordinators`) & Coordinator Form (`/coordinators/new`)
- **Routes**: `/coordinators`, `/coordinators/new` | **Source**: `client/admin/pages/Coordinators.jsx` (342 lines), `CoordinatorForm.jsx` (108 lines)
- **Purpose**: Provision coordinators, assign events, reset passwords, delete accounts.
- **API**: `GET /users?role=coordinator`, `GET /events?limit=200`, `POST /users/coordinators`, `PATCH /users/:id/assign-events`, `PATCH /users/:id/reset-password`, `DELETE /users/:id`.
- **Limitations & Missing**: `fetchEvents()` redundantly re-runs on every `search` and `statusFilter` change (`L52`); un-debounced search; `PATCH /users/:id/deactivate` and `PUT /users/:id` exist on backend (`routes/users.js`) with no UI.
- **Proposed Layout & Workflow**: Administration workspace with debounced search, cached events list, and deactivate/edit drawer.
- **Backend Changes**: Wire `PATCH /users/:id/deactivate` and `PUT /users/:id`. | **Workspace**: Operations Centre / Administration | **Priority**: P2 | **Acceptance Criteria**: Events fetched once; deactivate & edit supported with audit logging.

#### 9. Users (`/users`) & User Detail (`/users/:id`)
- **Routes**: `/users`, `/users/:id` | **Source**: `client/admin/pages/Users.jsx` (337 lines), `UserDetail.jsx` (271 lines)
- **Purpose**: Inspect users, block/unblock, reset password, delete, view registration & order history.
- **API**: `GET /users`, `GET /users/:id/detail`, `PATCH /users/:id/block`, `PATCH /users/:id/unblock`, `PATCH /users/:id/reset-password`, `DELETE /users/:id`.
- **Limitations & Missing**: Un-debounced search; no user edit UI (`PUT /users/:id` is backend-only) or deactivate UI (`PATCH /users/:id/deactivate`); `POST /auth/register` (superadmin user creation) has no UI.
- **Workspace**: Participant Centre / Administration | **Priority**: P1 | **Acceptance Criteria**: Debounced search, role/status editing, and unified detail drawer/page.

#### 10. Registrations (`/registrations`) & Registration Detail (`/registrations/:id`)
- **Routes**: `/registrations`, `/registrations/:id` | **Source**: `client/admin/pages/Registrations.jsx` (423 lines), `RegistrationDetail.jsx` (279 lines)
- **Purpose**: Password-gated registration list, expandable team rosters, detail view, cancel, delete.
- **API**: `POST /auth/verify-password`, `GET /events?limit=200`, `GET /registrations`, `GET /registrations/:id`, `PATCH /registrations/:id/cancel`, `DELETE /registrations/:id`.
- **Limitations & Missing**: Un-debounced `search`/`referralFilter`; `POST /registrations/:id/resend-email` exists on backend (`routes/registrations.js`) with **no UI button**; `teamConsistency.service.js` is **not** integrated into `registrationService`/`teamService`, risking `confirmedMemberCount` drift on cancel/delete.
- **Workspace**: Participant Centre | **Priority**: P0 | **Acceptance Criteria**: Resend Ticket Email button wired; team consistency reconciled on cancel/delete; debounced filters.

#### 11. Teams List (`/teams`)
- **Route**: `/teams` | **Source**: `client/admin/pages/TeamsList.jsx` (301 lines)
- **Purpose**: Split master-detail team view, remove member, cancel team registration.
- **API**: `GET /events?limit=200`, `GET /teams`, `GET /teams/:id`, `PATCH /teams/:id/cancel`, `DELETE /teams/:id/members/:userId`.
- **Limitations & Missing**: Un-debounced search; `useAuth` imported (`L17, L26`) but `user` unused — cancel/remove buttons visible to non-superadmin admins in UI even though `readOnlyAdmin` blocks them on backend; missing `teamConsistency` integration.
- **Workspace**: Participant Centre | **Priority**: P0 | **Acceptance Criteria**: Role-gated mutation controls + `teamConsistency` sync on member removal/cancellation.

#### 12. Tickets List (`/tickets-list`)
- **Route**: `/tickets-list` | **Source**: `client/admin/pages/TicketsList.jsx` (391 lines)
- **Purpose**: Flat List & Team Cluster views of QR tickets; mark-used, cancel, delete.
- **API**: `GET /events?limit=200`, `GET /tickets`, `PATCH /tickets/:id/mark-used`, `PATCH /tickets/:id/cancel`, `DELETE /tickets/:id`.
- **Limitations & Missing**: Uses native `window.confirm` for delete (`L80`) instead of `ConfirmWithPassword`; un-debounced search; backend `GET /tickets/search/:ticketId` and `GET /tickets/event/:eventId` have no dedicated UI.
- **Workspace**: Participant Centre | **Priority**: P1 | **Acceptance Criteria**: Replace `window.confirm` with `ConfirmWithPassword`; debounce search.

#### 13. Payments (`/payments`)
- **Route**: `/payments` | **Source**: `client/admin/pages/Payments.jsx` (291 lines)
- **Purpose**: Password-gated payment audit trail and manual payment verification.
- **API**: `POST /auth/verify-password`, `GET /events?limit=200`, `GET /payments`, `PATCH /payments/:id/verify`.
- **Limitations & Missing**: Un-debounced search; backend `GET /payments/revenue-stats` is unused (`BACKEND ONLY`).
- **Workspace**: Finance Centre | **Priority**: P1 | **Acceptance Criteria**: Debounced search; integrate revenue-stats summary into Finance Centre header.

#### 14. Orders List (`/orders`) & Order Detail (`/orders/:id`)
- **Routes**: `/orders`, `/orders/:id` | **Source**: `client/admin/pages/OrdersList.jsx` (213 lines), `OrderDetail.jsx` (264 lines)
- **Purpose**: Inspect Razorpay orders, linked registrations, and force-fulfill stuck orders.
- **API**: `GET /orders`, `GET /orders/:id`, `POST /orders/:id/force-fulfill`.
- **Limitations & Missing**: `OrdersList` lacks an explicit empty-state row; `POST /orders/:id/retry-fulfillment` and `PATCH /orders/:id/refund` exist on backend (`routes/orders.js`) with **no UI**; `markRefunded` only updates DB status and does not call Razorpay Refunds API.
- **Workspace**: Finance Centre | **Priority**: P0 | **Acceptance Criteria**: Empty state added; `retry-fulfillment` wired; `refund` UI gated with explicit Razorpay-manual/API safeguard.

#### 15. Referrals (`/referrals`)
- **Route**: `/referrals` | **Source**: `client/admin/pages/Referrals.jsx` (520 lines)
- **Purpose**: Referral analytics (`overview`) + code mapping CRUD, unmapped codes, leaderboard (`superadmin` only).
- **API**: `GET /referrals/analytics/{summary,codes}`, `GET /referrals/leaderboard`, `GET /referrals/unmapped-codes`, `GET /referrals/mappings`, `POST/PUT /referrals/mappings`.
- **Limitations & Missing**: Fires 5 concurrent API calls on mount regardless of active tab (`L89-90, L113`).
- **Workspace**: Finance Centre | **Priority**: P2 | **Acceptance Criteria**: Lazy-fetch tab data only when tab is active.

#### 16. Alumni Management (`/alumni`)
- **Route**: `/alumni` | **Source**: `client/admin/pages/AlumniManagementPage.jsx` (519 lines)
- **Purpose**: Filter alumni submissions, toggle priority star, inspect detail modal, export CSV.
- **API**: `GET /admin/alumni`, `PATCH /admin/alumni/:id/priority`, `GET /admin/alumni/:id`, inline `fetch('/api/admin/alumni/export')`.
- **Limitations & Missing**: Export uses raw `fetch` (`L166-169`) bypassing `api.js` 401 refresh interceptor; backend `PATCH /priority` lacks `readOnlyAdmin` and `auditLog` middleware; inline pagination.
- **Workspace**: Participant Centre | **Priority**: P2 | **Acceptance Criteria**: Route export through `api.js` blob download; add `readOnlyAdmin`/`auditLog` on backend.

#### 17. Audit Logs (`/audit-logs`)
- **Route**: `/audit-logs` | **Source**: `client/admin/pages/AuditLogs.jsx` (185 lines)
- **Purpose**: Superadmin audit trail viewer.
- **API**: `GET /audit-logs/actions`, `GET /audit-logs`.
- **Limitations & Missing**: **CRITICAL BUG**: `routes/auditLogs.js` queries `PaymentAuditLog` (Razorpay webhook logs) instead of `AuditLog` (admin actions written by `auditLog.js` middleware: `DELETE_EVENT`, `FORCE_FULFILL_ORDER`, `BLOCK_USER`, etc.)! General admin audit logs have **no endpoint or UI**.
- **Workspace**: Administration | **Priority**: P0 | **Acceptance Criteria**: Expose `AuditLog` viewer separately or alongside `PaymentAuditLog` tabs with full redaction.

#### 18. Export Data (`/export`)
- **Route**: `/export` | **Source**: `client/admin/pages/Export.jsx` (316 lines)
- **Purpose**: Rate-limited CSV/XLSX export of Participants, Payments, Orders, Attendance, Tickets.
- **API**: `GET /events?limit=200`, `GET /export/:type`.
- **Limitations & Missing**: Works well; should be accessible contextually from Participant/Finance/Operations workspaces as well as Analytics.
- **Workspace**: Analytics | **Priority**: P2 | **Acceptance Criteria**: Contextual export shortcuts + preserved rate-limit error handling.

#### 19. Hackathon Import (`/hackathon`)
- **Route**: `/hackathon` | **Source**: `client/admin/pages/HackathonImport.jsx` (1147 lines)
- **Purpose**: Manage imported hackathon teams + 4-step CSV/XLSX import wizard (`upload` -> `mapping` -> `verification` -> `import`).
- **API**: `GET /hackathon/{teams,batches,stats,export}`, `PATCH /hackathon/teams/:id/{promote,suspend,restore,remove}`, `DELETE /hackathon/teams/:id`, `POST /hackathon/import-{parse,validate,execute}`.
- **Limitations & Missing**: `fetchTeams()` fires 3 `/hackathon/teams` requests + `batches` + `stats` (5 requests per filter change); un-debounced search; sequential bulk export with 1s `setTimeout`s; `GET /hackathon/teams/:id` & `DELETE /hackathon/batch` have no UI; `importExecute` runs N+1 sequential queries and ignores `Team.confirmedMemberCount`.
- **Workspace**: Participant Centre / Operations Centre | **Priority**: P1 | **Acceptance Criteria**: Combine counts into `/hackathon/stats`, debounce search, and add batch delete confirmation UI.

#### 20. Bulk Email (`/bulk-email`, `/bulk-email/jobs`, `/bulk-email/jobs/:jobId`)
- **Routes**: `/bulk-email`, `/bulk-email/jobs`, `/bulk-email/jobs/:jobId` | **Source**: `client/admin/pages/BulkEmail.jsx` (786 lines), `BulkEmailJobs.jsx` (209 lines), `BulkEmailJobDetail.jsx` (246 lines)
- **Purpose**: Compose/send bulk emails and monitor job progress.
- **API**: `GET /mail/recipients` (300ms debounced), `POST /mail/upload-recipients`, `POST /mail/jobs`, `GET /mail/jobs`, `GET /mail/jobs/:jobId`.
- **Limitations & Missing**: Backend `GET /mail/sender-identities`, `POST /mail/jobs/:jobId/retry`, and `POST /mail/jobs/:jobId/cancel` are **BACKEND ONLY** (no UI buttons on `BulkEmailJobDetail`); polling runs every 3–4s while active; preview modal uses `dangerouslySetInnerHTML`.
- **Workspace**: Communications | **Priority**: P1 | **Acceptance Criteria**: Wire Retry Failed & Cancel Job buttons in `BulkEmailJobDetail`, sanitize HTML preview, fetch sender identities dynamically.

#### 21. Certificates (`/certificates`)
- **Route**: `/certificates` | **Source**: `client/admin/pages/Certificates.jsx` (224 lines) + `admin/components/CertificateSystem/*`
- **Purpose**: 5-step client-side PDF certificate generator, ZIP exporter, and email sender with `localStorage` checkpointing.
- **API**: `POST /mail/send-certificate`, `POST /certificates/register`.
- **Limitations & Missing**: Eagerly imports `xlsx` into main bundle; sends 2 HTTP requests per recipient sequentially; `GET /certificates` (list issued certificates) is **BACKEND ONLY**; `ISS-014` (`Step5EmailDelivery.jsx` empty CSS module classes).
- **Workspace**: Operations Centre | **Priority**: P1 | **Acceptance Criteria**: Lazy-load `xlsx`/`jspdf`, fix `Step5EmailDelivery.jsx` styles (`ISS-014`), add Issued Certificates list tab via `GET /certificates`.

---

### 2.3 Coordinator Pages (`client/coordinator/pages/*`)

#### 22. Coordinator Dashboard (`/dashboard` when `selectedRole === 'coordinator'`)
- **Route**: `/dashboard` | **Source**: `client/coordinator/pages/Dashboard.jsx` (133 lines)
- **Purpose**: Show assigned events and quick links to Participants, Teams, Attendance, QR Scanner.
- **API**: `GET /users/me/profile`.
- **Limitations & Missing**: "Contact Admin" button (`L72`) has no handler; no live attendance counts on cards.
- **Workspace**: Command Centre / Operations Centre | **Priority**: P1 | **Acceptance Criteria**: Remove dead button or link to support info; show quick check-in stats.

#### 23. Coordinator Participants (`/events/:id/participants`)
- **Route**: `/events/:id/participants` | **Source**: `client/coordinator/pages/Participants.jsx` (403 lines)
- **Purpose**: Event-scoped participant list, manual check-in, export.
- **API**: `GET /events/:id`, `GET /registrations`, `PATCH /registrations/:regId/mark-attendance`, `GET /export/participants`.
- **Limitations & Missing**: **BUG**: `search` state is NOT passed to `GET /registrations` (`L46`), so typing in search refetches page 1 unfiltered; duplicate initial fetch (`L58-63`).
- **Workspace**: Operations Centre | **Priority**: P0 | **Acceptance Criteria**: Pass `search` param, debounce input, remove duplicate `useEffect`.

#### 24. Coordinator Teams (`/events/:id/teams`)
- **Route**: `/events/:id/teams` | **Source**: `client/coordinator/pages/Teams.jsx` (259 lines)
- **Purpose**: View team-wise attendance breakdown.
- **API**: `GET /events/:id`, `GET /attendance/:eventId/teams`.
- **Limitations & Missing**: Un-debounced search; no bulk team check-in.
- **Workspace**: Operations Centre | **Priority**: P2 | **Acceptance Criteria**: Debounce search; mobile-friendly team cards.

#### 25. Coordinator Attendance (`/events/:id/attendance`)
- **Route**: `/events/:id/attendance` | **Source**: `client/coordinator/pages/Attendance.jsx` (246 lines)
- **Purpose**: Toggle ticket attendance (`used`/`valid`/`cancelled`).
- **API**: `GET /events/:id`, `GET /attendance/:eventId`, `PATCH /attendance/ticket/:ticketId`.
- **Limitations & Missing**: Un-debounced search; backend `PATCH /attendance/ticket/:ticketId` lacks `readOnlyAdmin` and `auditLog` middleware.
- **Workspace**: Operations Centre | **Priority**: P1 | **Acceptance Criteria**: Debounce search; add `auditLog` on backend toggle.

#### 26. Coordinator QR Scanner (`/events/:id/scan`)
- **Route**: `/events/:id/scan` | **Source**: `client/coordinator/pages/QRScanner.jsx` (329 lines)
- **Purpose**: Live camera QR ticket verification (`html5-qrcode`).
- **API**: `GET /events/:id`, `GET /tickets/verify/:eventId/:ticketId`.
- **Limitations & Missing**: Eagerly bundles `html5-qrcode`; artificial `800ms` `setTimeout` (`L60`) slows high-throughput check-in queues; no manual ticket-ID fallback input (`GET /tickets/search/:ticketId` exists on backend!).
- **Workspace**: Operations Centre | **Priority**: P1 | **Acceptance Criteria**: Lazy-load scanner, remove artificial 800ms delay, add manual Ticket ID fallback via `/tickets/search/:ticketId`.

---

### 2.4 Backend-Only Endpoints Without Admin UI (13 Endpoints)
1. `POST /api/auth/register` (create admin/superadmin account)
2. `GET /api/users/:id` (raw user fetch; UI uses `/:id/detail`)
3. `PUT /api/users/:id` (edit user profile/role)
4. `PATCH /api/users/:id/deactivate` (soft-deactivate user)
5. `POST /api/registrations` (admin/manual registration)
6. `POST /api/registrations/:id/resend-email` (resend ticket confirmation email)
7. `GET /api/tickets/event/:eventId` & `GET /api/tickets/search/:ticketId` (ticket lookup by event/ID)
8. `GET /api/payments/revenue-stats` (revenue summary)
9. `POST /api/orders/:id/retry-fulfillment` (retry failed order fulfillment)
10. `PATCH /api/orders/:id/refund` (mark order refunded in DB)
11. `GET /api/analytics/events` (per-event revenue & alumni counts)
12. `GET /api/hackathon/teams/:id` & `POST /api/hackathon/import` (team detail / direct import)
13. `GET /api/mail/sender-identities`, `POST /api/mail/jobs/:jobId/retry`, `POST /api/mail/jobs/:jobId/cancel`
14. `GET /api/certificates` (list all issued certificates)

