# Functional Defect Correction Report (Phase 02B.1)

1. **ISS-007 (`lakshya/client/src/components/Timeline.jsx:2`)**:
   - **Root Cause**: `ScheduleModal` rendered `<Globe size={16} />` (`line 171`) for Hackathon events without importing `Globe` from `lucide-react`.
   - **Fix**: Added `Globe` to `import { Calendar, MapPin, X, Clock, Globe } from 'lucide-react';`.
2. **ISS-008 (`lakshya-admin/client/admin/pages/RegistrationDetail.jsx:65-74, 113-124`)**:
   - **Root Cause**: Called `PATCH /registrations/${id}/status` which does not exist on `lakshya-admin/server/src/routes/registrations.js` (404 `ROUTE_NOT_FOUND`).
   - **Fix**: Wired cancellation to `PATCH /registrations/${id}/cancel` (`superadmin` only, hidden when already `cancelled`), matching the authoritative backend route.
3. **ISS-009 (`lakshya-admin/client/admin/pages/CertificateValidator.jsx:5`)**:
   - **Root Cause**: Read `import.meta.env.VITE_API_BASE_URL` instead of `VITE_API_URL`.
   - **Fix**: Updated to `import.meta.env.VITE_API_URL || '/api'`.

