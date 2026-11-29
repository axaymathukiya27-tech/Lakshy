# Audit Log Redaction Report (Phase 02A.2)
- **ISS-015 (`middleware/auditLog.js`)**: Added `SENSITIVE_KEYS` redaction (`password`, `newPassword`, `adminPassword`, `token`, `refreshToken` -> `'[REDACTED]'`) before serializing `req.body` into `AuditLog.details`.

