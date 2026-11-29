# Coordinator Security Report (Phase 02A.2)
- **ISS-002 (`routes/auth.js`)**: `POST /api/auth/register` is now protected by `protect, authorize('superadmin')`, preventing public coordinator self-registration.
- **ISS-010 (`middleware/auth.js`)**: `protect` now queries `User.findById(decoded.id).select('-passwordHash').lean()`, rejects inactive/missing users (`401`), and populates `req.user.assignedEvents`.

