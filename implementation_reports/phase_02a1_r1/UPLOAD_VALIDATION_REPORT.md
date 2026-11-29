# Upload Validation Report (R1-E)
- `coreMembers.routes.js`: `handleUpload` wraps `upload.single('file')` and returns `413` on `LIMIT_FILE_SIZE` (>2 MB) and `400` on `UNSUPPORTED_FILE_TYPE` / `MulterError`.
- `coreMember.controller.js`: `xlsx.read` wrapped in `try/catch`, returning `400` on malformed/empty spreadsheets.
- Note: Extension filtering is a first-line check, not full magic-byte content validation.

