# Regression Test Report (Phase 02A.1-R1)
- **Command**: `NODE_OPTIONS="--experimental-vm-modules" npx jest --runInBand --forceExit --detectOpenHandles`
- **Result**: **2 test suites passed, 2 total; 39 tests passed, 0 failed; Exit code: 0** (8.875 s).
  - `src/tests/pricingEngine.test.js`: 22/22 passed.
  - `src/tests/phase02a1Security.test.js`: 17/17 passed (real `app.js`, `pricingEngine.service.js`, `teams.controller.js`, `registrations.controller.js`, `coreMembers.routes.js`, `alumni.routes.js`).

