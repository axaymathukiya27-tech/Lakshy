# Regression Protection Matrix (B07)

| Protected Functionality | Current Test Coverage | Required Tests (Unit / Integration / E2E) |
|---|---|---|
| Pricing Engine (`pricingEngine.service.js`, `pricingCalculator.js`) | 22 mocked Jest tests (inline copies) | Refactor `pricingEngine.test.js` to import real modules |
| Auth & OTP (`lakshya/server`, `lakshya-admin/server`) | None | `supertest` integration tests for login, OTP, RBAC, `protect` |
| Solo & Team Registrations + Payment Bypass Guard | None | `supertest` tests verifying paid events cannot bypass checkout |
| Razorpay Verification & Webhook Idempotency | None | `supertest` tests with mocked HMAC signatures & `WebhookEvent` |
| Coordinator Scoping & Attendance/QR | None | `supertest` tests verifying `assignedEvents` isolation |
| Bulk Email & Certificates | None | Unit tests for PDF hash extraction & `CertificateValidator` |
| Public Navigation, 3D & Checkout UI | None | Playwright E2E tests (using isolated test DB & mocked Razorpay) |

