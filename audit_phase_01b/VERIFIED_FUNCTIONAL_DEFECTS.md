# Verified Functional Defects (B04)

| ID | Defect | Exact Location | Root Cause | Severity | Dependency |
|---|---|---|---|---|---|
| **ISS-007** | `Timeline.jsx` crashes on Hackathon schedule click | `lakshya/client/src/components/Timeline.jsx:2,171` | `<Globe size={16} />` used without importing `Globe` from `lucide-react` | **Critical** | None |
| **ISS-008** | `RegistrationDetail.jsx` status update returns 404 | `lakshya-admin/client/admin/pages/RegistrationDetail.jsx:70` | Calls `PATCH /registrations/:id/status` which does not exist on backend | **High** | Backend routes |
| **ISS-009** | `CertificateValidator.jsx` fails cross-origin in prod | `lakshya-admin/client/admin/pages/CertificateValidator.jsx:5` | Reads `VITE_API_BASE_URL` instead of `VITE_API_URL` | **High** | None |
| **ISS-013** | `CheckoutPage` / `HackathonCheckoutPage` double-click payment bug | `CheckoutPage.jsx:604`, `HackathonCheckoutPage.jsx:57` | `setSelectedPaymentMethod` not flushed before invoking submit | **Medium** | None |
| **ISS-014** | `Step5EmailDelivery.jsx` delivery status UI unstyled | `Step5EmailDelivery.jsx:395-552` | References 12 empty CSS module classes | **Medium** | None |
| **ISS-016** | `lakshya/client` ESLint errors & hook warnings | `lakshya/client/src/**/*.jsx` | Unused imports/vars (`no-unused-vars`) & missing hook deps | **Low** | None |

