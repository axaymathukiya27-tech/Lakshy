# Phase 05B — Authoritative Metric Dictionary

All Command Centre metrics are computed from MongoDB in `server/src/services/commandCentreService.js` using `Asia/Kolkata` (`+05:30`) day boundaries.

| Metric | Source Collection(s) & Filter | Semantics & Rules |
| :--- | :--- | :--- |
| `totalRegistrations` | `Event`, `Team`, `Registration` | Unit-compatible registration count: non-`withdrawn` `Team` documents for `eventType === 'team'` + non-`cancelled` solo `Registration` documents (`teamId: null`) for `eventType === 'solo'` within `[startUtc, endUtc]`. |
| `totalParticipants` | `Registration` (`status != 'cancelled'`) | Total participant registration records in `[startUtc, endUtc]`. |
| `distinctParticipants` | `Registration` (`status != 'cancelled'`) | Count of unique `userId` values in `[startUtc, endUtc]` (multi-event user counted once). |
| `confirmedRegistrations` | `Registration` (`status === 'confirmed'`) | Confirmed participant records in `[startUtc, endUtc]`. |
| `pendingRegistrations` | `Registration` (`status === 'pending'`) | Pending participant records in `[startUtc, endUtc]`. |
| `freeRegistrations` | `Registration` (`status != 'cancelled'`) on events with `isPaid === false \|\| registrationFee === 0` | Free event participant records in `[startUtc, endUtc]`. |
| `grossCapturedRevenue` | `Transaction` (`status === 'SUCCESS'`, `created_at` in `[startUtc, endUtc]`) | Sum of `Transaction.amount` in INR rupees. Never estimated from `registrations * fee` and never double-counted with `Order`. |
| `pendingPaymentAmount` / `Count` | `Order` (`status` in `['pending','payment_initiated','fulfilling']`) | Uncaptured orders in `[startUtc, endUtc]`, kept separate from captured revenue. |
| `refundedAmount` / `Count` | `Order` (`status === 'refunded'`) | Sum of `Order.totalAmount` for DB-marked refunded orders. |
| `netRevenue` | Derived (`max(0, grossCapturedRevenue - refundedAmount)`) | Accompanied by `refundTrackingNote` explaining live gateway refund sync is not connected. |
| `failedPaymentCount` / `Amount` | `Transaction` (`status === 'FAILED'`) | Exposed only when `viewer.role === 'superadmin'`; `null` for `admin`. |
| `capacityPercent` | `allTimeRegistrations / Event.capacity * 100` | Uses all-time unit-compatible fill vs `Event.capacity`. Numeric percentage is **never clamped** at `100%`; visual bar width caps at `100%`. |
| `deltaPct` / `deltaStatus` | Current vs equal-length prior IST window | Returns `null` (with `deltaStatus: 'new' \| 'flat'`) when prior period is `0` — never `Infinity` or `NaN`. |

