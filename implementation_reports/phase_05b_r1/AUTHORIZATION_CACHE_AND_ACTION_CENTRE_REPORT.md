# Phase 05B — Authorization, Cache and Action Centre Report

**Lakshya Control — Phase 05B-R1 Independent Authorization / Cache / Action Centre Review**

---

## 1. Authorization

- Endpoint: `GET /api/dashboard/command-centre` → `protect` + `authorize('admin', 'superadmin')`.
- Verified behavior (Phase 05B automated suite, re-executed within 11/11 pass):
  - Unauthenticated → `401`; coordinator → `403`; admin → `200`.
- Failed payment visibility: restricted to superadmin (`failedPaymentCount` / `failedPaymentAmount` returned only when `viewerIsSuperadmin`; `null` for admin) — confirmed in service and suite (`admin hides failedPaymentCount/failedPaymentAmount (null)`).

## 2. Cache Isolation

- Cache implementation: module-level `Map` (`responseCache`) with key `${viewerRole}:${range}:${fromDay}:${toDay}:${eventId || 'all'}`.
- TTL `30s`; max entries `100` (oldest evicted).
- Authorization-aware key includes `viewerRole` → role isolation between successive requests.
- Event and date-range isolation via key components; custom ranges isolated via `fromDay`/`toDay`.
- Expiry-based invalidation; explicit `clearCommandCentreCache` used by tests.

## 3. Action Centre

- Thresholds centralized in `server/src/config/actionCentreConfig.js` (near 80, critical 95, over 100; closingSoon 24h; upcoming 48h).
- Alert rules implemented: `cap-over`, `cap-critical`, `cap-near`, `deadline`, `upcoming`, `coord-missing`, `pay-inconsistency`.
- Deterministic ordering (severity critical→high→warning→info, then alert id).
- Payment-inconsistency alert restricted to superadmin.

## 4. Findings — Authorization / Cache / Action Centre

- **No blocking findings.** All tested isolation and visibility requirements were satisfied.
- **NB-3 (non-blocking):** Action Centre payment-inconsistency alert id uses internal Mongo `_id` whereas documentation specifies `pay-inconsistency-<orderId>`.

---

## 5. Conclusion

Authorization, cache isolation and Action Centre behavior verified as consistent with requirements.

**Status: PASS (no blocking findings).**

---

## 6. Handoff

See `PHASE_05B_ACCEPTANCE_VERDICT.md`.
