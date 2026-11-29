# Performance and Technical Optimization Plan
**Phase 05-0 — Measured & Structural Performance Audit**

---

## 1. Frontend Performance Findings (`D:\Lakshya\lakshya-admin\client`)

### Measured Code & Dependency Findings
1. **Zero Route-Level Code Splitting (`src/App.jsx:6-39`)**:
   - All 26+ page modules are eagerly imported at startup, pulling heavy libraries into the initial bundle:
     - `chart.js` (`^4.4.3`) + `react-chartjs-2` (`^5.2.0`) via `Dashboard`, `EventInsights`, `HackathonImport`
     - `html5-qrcode` (`^2.3.8`) via `QRScanner`
     - `jspdf` (`^4.2.1`) via `Certificates`
     - `xlsx` (`^0.18.5`) statically imported via `Certificates -> excelParser.js:1`
     - `pdfjs-dist` (`^5.6.205`) via `CertificateValidator` (dynamically imported in `pdfExtractor.js:21`, but component itself is eagerly loaded)
   - **Action**: Convert all route imports in `App.jsx` to `React.lazy(() => import(...))` wrapped in `<Suspense>`, and dynamically import `xlsx` inside `excelParser.js` on user file selection.
2. **Duplicate & Redundant API Requests**:
   - `admin/pages/Dashboard.jsx:113-114`: Fires `fetchStats()` and `fetchEventSummary()` in separate `useEffect`s on every filter change, plus `GET /events?limit=200`.
   - `admin/pages/Coordinators.jsx:52`: Re-fetches `GET /events?limit=200` on every `search` and `statusFilter` change.
   - `admin/pages/HackathonImport.jsx:129-185`: Fires **5 requests** per filter/page change (3 calls to `/hackathon/teams` + `/batches` + `/stats`).
   - `admin/pages/Referrals.jsx:89-114`: Fires **5 requests** on mount for superadmins regardless of active tab.
   - `coordinator/pages/Participants.jsx:58-63`: Fires duplicate `fetchRegs()` on mount and omits `search` from query params.
3. **Un-Debounced Search Inputs**:
   - 13 list/search pages trigger API calls on every keystroke (`Events`, `Users`, `Coordinators`, `Registrations`, `TeamsList`, `TicketsList`, `Payments`, `OrdersList`, `AuditLogs`, `HackathonImport`, `Participants`, `Teams`, `Attendance`).
   - **Action**: Apply a shared `300ms` `useDebouncedValue` hook across all search inputs.
4. **Polling & Sequential Loops**:
   - `BulkEmailJobs.jsx:51` (4s) and `BulkEmailJobDetail.jsx:60` (3s) poll continuously while jobs are active (acceptable with visibility-tab pause `document.visibilityState === 'visible'`).
   - `Certificates -> emailService.js:127-188` sends 2 sequential HTTP requests (`send-certificate` + `register`) per recipient; `HackathonImport.jsx:245-264` uses 1s `setTimeout` chains for bulk exports.
5. **Glass Rendering & Mobile Performance**:
   - Multiple overlapping `backdrop-filter: blur(18px)` layers can cause GPU compositor pressure on low-end mobile devices.
   - **Action**: Keep `backdrop-filter` scoped to primary `.glass` panels (avoid nested blurs inside table rows), disable heavy decorative environment layers on `<780px` (`.env-arch-left`, `.env-horizon` hidden), and honor `@media (prefers-reduced-motion: reduce)`.

---

## 2. Backend & Database Performance Findings (`D:\Lakshya\lakshya-admin\server`)

### N+1 & Sequential Loop Risks
1. `services/hackathonService.js` (`importExecute`, `L269-450`): Loops team-by-team and member-by-member running sequential `User.findOne`/`create`/`save`, `HackathonTeam.findOne`, `Team.findOne`/`create`, `TeamMember.findOne`/`create`.
2. `services/hackathonService.js` (`deleteTeam` & `deleteBatch`, `L687-745`): Loops per member calling `Registration.countDocuments` + `User.findByIdAndDelete`, and `deleteBatch` loops sequentially over teams.
3. `services/orderService.js` (`forceFulfillOrder` / `retryFulfillment`, `L347-450`): Sequential per-member `TeamMember.findOneAndUpdate`, `Registration.findOne`/`create`, `Ticket.findOne`/`create` inside a transaction.

### Missing Database Indexes (Verified Against `models/*.js`)
| Model | Current Indexes | Missing Index Needed | Affected Query / Service |
|---|---|---|---|
| `Transaction.js` | `transaction_id`, `razorpay_order_id`, `user_id` | `{ status: 1, created_at: -1 }`, `{ razorpay_payment_id: 1 }`, `{ event_ids: 1 }` | `analyticsService.getDashboardStats`, `orderService.getReconciliationReport` (`$lookup` on `razorpay_payment_id`), `eventRegistrationMetricsService` |
| `Registration.js` | `{ userId, eventId }`, `{ eventId, createdAt }`, `{ checkedIn, eventId }`, `referralCodeUsed`, `orderId` | `{ teamId: 1, status: 1 }`, `{ status: 1, createdAt: -1 }` | `teamService.getTeams`, `eventRegistrationMetricsService` |
| `Ticket.js` | `ticketId`, `{ userId, eventId }`, `registrationId` | `{ eventId: 1, status: 1 }` | `analyticsService.getDashboardStats` (`Ticket.countDocuments`), `attendanceService` |
| `Order.js` | `orderId`, `{ userId, createdAt }`, `{ status, createdAt }`, `razorpayOrderId`, `razorpayPaymentId` | Unbounded `$elemMatch` on `itemsSnapshot` | `analyticsService.getDashboardStats` |

### Caching & Aggregation Opportunities
- **Dashboard Summary Cache**: Short-lived in-memory TTL cache (15–30s, invalidated on registration/order/event mutations) or single consolidated MongoDB `$facet` aggregation for `/api/analytics/dashboard` + `/api/admin/event-summary`.
- **Regex Search Optimization**: `routes/auditLogs.js` and `registrationService.getRegistrations` use unanchored case-insensitive `$regex`, forcing scans; prefer prefix regex (`^...`) or indexed normalized fields (`normalizedEmail`, `orderId`) where possible.

