# Phase 05C-C2 — Deterministic Security Test Matrix (`C2.5`)

- **Total Backend Tests (`npm test`)**: **21/21 passed** across 5 suites (`0` failed, isolated MongoDB, natural termination):
  - `phase02a2AdminSecurity.test.js`: 5/5 passed
  - `phase05aTargetedFixes.test.js`: 2/2 passed
  - `phase05bCommandCentre.test.js`: 5/5 passed
  - `phase05cEditions.test.js`: 5/5 passed
  - `phase05cC2Security.test.js`: 4/4 passed:
    1. `C2.1`: Registration creation persists `editionId` on `Registration`, `Team`, `Ticket`, and `Payment`; rejects cross-edition parent mismatch (`404`); ignores injected body `editionId`; verifies scoped listing and Command Centre KPI contribution.
    2. `C2.2`: Enforces edition-constrained DB mutations across `cancel`, `resend-email`, `mark-attendance`, `retry-fulfillment` (cross-edition `404` with DB unchanged vs same-edition `200`).
    3. `C2.3`: Rejects static env-token (`ISOLATED_MIGRATION_TOKEN`) and fake dev DB names (`lakshya_admin_test_fake`) in `assertSafeMigrationTarget`; allows only harness-provisioned `isTrustedIsolatedConnection`.
    4. `C2.4`: Concurrent `READY -> ACTIVE` produces `200 / 409` with `activeCount === 1`; standalone MongoDB blocks multi-doc handover (`409`) without mutating existing `ACTIVE` edition.

