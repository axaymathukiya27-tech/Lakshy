# Phase 05B — Metric and Financial Correctness Report

**Lakshya Control — Phase 05B-R1 Independent Metric & Financial Correctness Review**

---

## 1. Authoritative Metric Dictionary vs. Implementation

Source of truth: `D:\Lakshya/implementation_reports\phase_05b\METRIC_DICTIONARY.md`; implementation: `server/src/services/commandCentreService.js` + `server/src/services/analytics/eventRegistrationMetricsService.js`.

| Metric | Dictionary Definition | Implementation Verification | Result |
|---|---|---|---|
| `totalRegistrations` | Unit-compatible: team docs (non-withdrawn) for team events + solo registrations (`teamId: null`) for solo events, within IST window | `computePeriodRegistrationsSummary` sums solo units + team counts; `getEventRegistrationMetrics` maps team/solo per event | **CONSISTENT** |
| `totalParticipants` | Non-cancelled `Registration` docs in window | Aggregate `$match status != cancelled`, `$sum: 1` | **CONSISTENT** |
| `distinctParticipants` | Unique `userId` in window (multi-event counted once) | `$addToSet: '$userId'` then length | **CONSISTENT** |
| `confirmedRegistrations` | `Registration.status === 'confirmed'` in window | `$sum` conditional | **CONSISTENT** |
| `pendingRegistrations` | `Registration.status === 'pending'` in window | `$sum` conditional | **CONSISTENT** |
| `freeRegistrations` | Non-cancelled registrations on events with `isPaid === false` or `registrationFee === 0` | `freeEventIds` from scoped events; countDocuments with free-event `$in` + window + status filter | **CONSISTENT** |
| `grossCapturedRevenue` | `Transaction.status === 'SUCCESS'`, `created_at` in window; INR; never estimated from registrations × fee; no double count with Order | Transaction aggregate `$sum amount` over SUCCESS; Order used only for refunds/pending | **CONSISTENT** |
| `pendingPaymentAmount` / `pendingPaymentCount` | Orders with status pending/payment_initiated/fulfilling in window, kept separate from captured | Order aggregate over those statuses | **CONSISTENT** |
| `refundedAmount` / `refundedOrdersCount` | Orders with status `refunded` | Order aggregate | **CONSISTENT** |
| `netRevenue` | Derived `max(0, grossCapturedRevenue − refundedAmount)` | Same | **CONSISTENT**; `refundTrackingNote` explains gateway refund sync not connected |
| `failedPaymentCount` / `failedPaymentAmount` | Transactions `status === 'FAILED'`; superadmin only | Superadmin-gated; `null` for admin | **CONSISTENT** |
| `capacityPercent` | `allTimeRegistrations / Event.capacity * 100`; never clamped; visual bar caps at 100% | `Number(((allTimeRegistrations / capacity) * 100).toFixed(1))`; `isOverCapacity = capacity > 0 && allTimeRegistrations > capacity`; panel clamps bar width only | **CONSISTENT** |
| `deltaPct` / `deltaStatus` | Current vs equal-length prior IST window; zero prior → null / `new` / `flat` | `computeDelta` | **CONSISTENT** |

---

## 2. Financial Correctness Verification

- **Captured revenue:** computed from `Transaction` (`status: 'SUCCESS'`) sums in INR — genuinely eligible captured funds; not estimated from registrations × fee; no double counting with Order (Order used only for pending/refund analytics).
- **Duplicate attempts:** captured revenue sums only `SUCCESS` transaction documents; synthetic test fixture used unique transaction IDs (`TX-05B-1`) and expected exact totals (INR 200 captured).
- **Order + Transaction:** revenue from Transaction; refund ledger from Order; no double counting identified.
- **Refunds:** only terminal `Order.status === 'refunded'` marks a refund completed (`markRefunded`); not requests/failed attempts; `netRevenue = max(0, grossCaptured − refundedAmount)`.
- **Pending payments:** excluded from captured revenue; reported separately (Orders: pending/payment_initiated/fulfilling).
- **Historical prices:** revenue uses actual `Transaction.amount`; not reconstructed from historical event fees.
- **Monetary units:** `currency: 'INR'`, amounts in rupees, formatting via `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })`.
- **Unsupported financial values:** failed-payment details `null` for non-superadmin; zero values only for genuinely empty data (empty-DB test).
- **Multi-event orders:** event scoping uses `Transaction.event_ids: { $in: [eventObjectId] }` and `Order.itemsSnapshot.eventId` for event-level attribution.
- **Synthetic fixture reconciliation (Phase 05B suite):** captured INR 200 / pending INR 200 / failed (count 1, amount INR 200); gross revenue 200; net 200; registrations 4 (3 solo + 1 team); participants 5; distinct 3; confirmed 4; pending 1; free 2; over-capacity 150% (3/2 solo).

**Financial review status: NO BLOCKING FINDINGS.**

---

## 3. Conclusion

Metric dictionary definitions, source computations, financial semantics and deterministic synthetic fixture expectations were reconciled and found consistent.

**Metric & financial correctness status: PASS (no blocking findings).**

---

## 4. Handoff

See `PHASE_05B_ACCEPTANCE_VERDICT.md` and sibling reports in `D:\Lakshya/implementation_reports/phase_05b_r1/`.
