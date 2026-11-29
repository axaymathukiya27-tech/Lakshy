# Real Database Regression Report (Phase 02B.3)
- **Public Backend (`NODE_OPTIONS="--experimental-vm-modules" npx jest --runInBand --detectOpenHandles`)**: **5/5 suites passed, 49/49 tests passed, exit code 0** (11.586 s), natural termination.
  - `phase02b3Integrity.test.js` (real MongoDB 9.0): **3/3 passed** (R4-D1 dryRun/backfill/idempotency, R4-D3 real-DB rollback + retry, R4-D4 interrupted-operation recovery).
  - `infraSmokeAndR3.test.js` (real MongoDB 9.0): **4/4 passed**.
  - `phase02a1Concurrency.test.js`: **3/3 passed**.
  - `phase02a1Security.test.js`: **17/17 passed**.
  - `pricingEngine.test.js`: **22/22 passed**.
- **Admin Backend (`npm test`)**: **1/1 suite, 5/5 tests passed, exit code 0**.

