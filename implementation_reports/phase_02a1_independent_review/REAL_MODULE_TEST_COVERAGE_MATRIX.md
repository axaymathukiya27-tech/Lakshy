# Real-Module Test Coverage Matrix (REVIEW-06)
- **Total Tests**: 39 (22 legacy inline mock-copy tests in `pricingEngine.test.js` + 17 real-module tests in `phase02a1Security.test.js`).
- **Real-Module Coverage (17 tests)**:
  - 5 unit tests importing actual `calculateLineItem` (`pricingEngine.service.js`).
  - 12 Express + `supertest` route/controller/middleware tests (`app.js`, `coreMembers.routes.js`, `alumni.routes.js`, `registrations.controller.js`, `teams.controller.js`, `auth.js`).
- **Missing Coverage (Deferred)**: Live MongoDB transaction concurrency tests and Razorpay webhook `supertest` integration tests.

