# Regression Test Report (Phase 02A.1)

- **Command**: `NODE_OPTIONS="--experimental-vm-modules" npx jest --runInBand --forceExit`
- **Result**: **2 test suites passed, 32 tests passed, 0 failed** (7.742 s).
  - `src/tests/pricingEngine.test.js`: 22/22 passed (legacy mocked suite).
  - `src/tests/phase02a1Security.test.js`: 10/10 passed (imports real `app.js`, `pricingEngine.service.js`, `coreMembers.routes.js`, `alumni.routes.js`, `registrations.controller.js`, `auth.js` via `supertest` with mocked Mongoose models).

