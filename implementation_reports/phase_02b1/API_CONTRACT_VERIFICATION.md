# API Contract Verification (Phase 02B.1)
- `RegistrationDetail.jsx` now calls `PATCH /registrations/${id}/cancel` (matching `lakshya-admin/server/src/routes/registrations.js:15`).
- `CertificateValidator.jsx` now reads `VITE_API_URL` (matching `lakshya-admin/client/src/services/api.js:3` and `.env.example:7`).

