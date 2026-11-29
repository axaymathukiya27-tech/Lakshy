# Real Database Regression Report (Phase 02A.1-R4)
- **Command**: `NODE_OPTIONS="--experimental-vm-modules" npx jest --runInBand --detectOpenHandles` (no `--forceExit`).
- **Result**: **4/4 suites passed, 46/46 tests passed, exit code 0**, natural Jest termination.
  - Real MongoDB (`infraSmokeAndR3.test.js`): **4/4 passed** (smoke, 2-for-1 paid slot race, free team invite, V03 stale-writer rejection).
  - Mocked Concurrency (`phase02a1Concurrency.test.js`): **3/3 passed**.
  - Real-Module Security (`phase02a1Security.test.js`): **17/17 passed**.
  - Legacy Mock-Copy (`pricingEngine.test.js`): **22/22 passed**.

