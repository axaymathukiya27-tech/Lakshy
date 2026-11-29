# Phase 02B — Functional Stability Plan (B09)

## Batch 1: Critical Runtime & Env Fixes
- **Issues**: ISS-007 (`Timeline.jsx` missing `Globe` import), ISS-009 (`CertificateValidator.jsx` `VITE_API_BASE_URL` -> `VITE_API_URL`), ISS-013 (`CheckoutPage`/`HackathonCheckoutPage` double-click payment bug), ISS-014 (`Step5EmailDelivery.jsx` unstyled classes).
- **Verification**: `npm run build` on both clients + manual/Playwright smoke check.

## Batch 2: Admin API Mismatches & Lint Cleanup
- **Issues**: ISS-008 (`RegistrationDetail.jsx` 404 `/status` -> wire `/cancel`, `/mark-attendance`, `/resend-email`), ISS-016 (`lakshya/client` ESLint `no-unused-vars` & hook warnings).
- **Verification**: `npm run lint` passes with 0 errors.

