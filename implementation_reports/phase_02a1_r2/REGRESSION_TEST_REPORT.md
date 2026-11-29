# Regression Test Report (Phase 02A.1-R2)
- **Command**: `NODE_OPTIONS="--experimental-vm-modules" npx jest --runInBand --detectOpenHandles` (no `--forceExit`).
- **Result**: **3/3 suites passed, 42/42 tests passed, 0 failed, exit code 0** (14.795 s), natural termination, zero open handles.
  - `phase02a1Concurrency.test.js`: 3/3 passed (real-module `app.js` + `teams.controller.js`).
  - `phase02a1Security.test.js`: 17/17 passed (real-module `app.js`, `pricingEngine.service.js`, `coreMembers.routes.js`, `alumni.routes.js`, `registrations.controller.js`, `teams.controller.js`).
  - `pricingEngine.test.js`: 22/22 passed (legacy inline mock-copy suite).

