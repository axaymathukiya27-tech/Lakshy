# Database & API Audit (A06)

Inspected `d:\Lakshya\lakshya\server` (17 Mongoose models, 13 route groups) and `d:\Lakshya\lakshya-admin\server` (18 Mongoose models, 15 route groups).

## 1. Critical Schema Divergences on Shared Collections
Both servers share the same MongoDB database but maintain separate ESM vs CommonJS models with breaking differences:
1. **`User.year` & `role`**: `lakshya/server` uses `String` enum (`'1st Year'..'PG'`) and lacks `'superadmin'`; `lakshya-admin/server` uses `Number` (`1..6`), omits `gender`, and adds `'superadmin'`. Updating a portal user from admin fails Mongoose validation.
2. **`Team.status` & `TeamMember.status`**: `lakshya/server` uses `['forming','confirmed','cancelled']` / `['pending','confirmed']`; `lakshya-admin/server` uses `['active','disqualified','withdrawn']` / `['pending','accepted','rejected']`. Cancelling a team in admin (`withdrawn`) is not recognized as `cancelled` by the portal.
3. **`Ticket`**: `lakshya-admin` lacks `'active'` in `status` enum, omits `issuedAt`, and encodes raw `ticketId` in QR vs JSON `{ ticketId, issuer }` in `lakshya/server`.
4. **`Order.itemsSnapshot`**: `lakshya/server` writes `subtotal` and `eventId: String`; `lakshya-admin` `analyticsService.js:403` aggregates `lineTotal`/`calculatedPrice` (always `0` revenue!) and `Order.js:23` omits `'hosted_checkout_callback'` from `verificationSource`.
5. **`PaymentAuditLog` & `AuditLog`**: `lakshya/server` writes `created_at/updated_at`; `lakshya-admin` sorts by `createdAt: -1`. `lakshya-admin` `GET /api/audit-logs` queries `PaymentAuditLog`, leaving admin `AuditLog` without any API viewer.
6. **`AlumniSubmission`**: `lakshya/server` omits `'Guest'` from `engagementRoles` enum, while `lakshya-admin` includes it.
7. **`Payment` vs `Transaction`**: `lakshya-admin` `paymentService.js` reads `Transaction` in `getPayments` but updates/aggregates legacy `Payment` in `verifyPayment` & `getRevenueStats`.

## 2. Missing Indexes & Unbounded Queries
- **Missing Indexes (`lakshya/server`)**: `Registration` (`eventId`, `teamId`, `orderId`, `status`), `Team` (`eventId`, `leaderId`), `TeamMember` (`userId`), `Ticket` (`registrationId`, `teamId`, `eventId`), `AlumniSubmission` (none). Duplicate index on `ReferralMapping.normalizedReferralCode`.
- **Unbounded Queries**: `lakshya/server` `GET /api/alumni/submissions`, `/payment/orders`, `/registrations`, `/tickets`, `/profile/*`, `/admin/payments/orphaned` have no `.limit()`. `lakshya-admin/server` allows arbitrary `?limit=999999` on most list endpoints and loads entire collections into memory in `attendanceService`, `exportService`, and `hackathonService`.

## 3. Data Integrity & API Gaps
- **Event Split-Brain**: `lakshya/server` serves events from `src/config/events.json`; `lakshya-admin/server` reads/writes MongoDB `Event`.
- **No Atomic Capacity Reservation**: `checkout.controller.js:116` and `registrations.controller.js` check capacity before payment without atomic reservation, risking overselling under concurrency.
- **Unescaped `$regex` (ReDoS)**: `req.query.search` passed raw into `$regex` across 12+ services in `lakshya-admin/server`.
- **Broken `ReferralCode.updateOne`**: `checkout.controller.js:560` calls unimported `ReferralCode`, silently failing on free orders.
- **Multi-Edition Readiness**: No `edition` or `year` field on `Event`, `Registration`, `Order`, `Ticket`, or `Team`.

