# Consolidated Correction Report (Phase 02A.2-R1)
- **AppError Fix (`hackathonController.js:4`)**: Added `const AppError = require('../middleware/AppError');`. Path traversal on `POST /api/hackathon/import-validate` now returns HTTP `400` (`Invalid fileName: path traversal not allowed`) instead of `500`.
- **Permanent Test Runner**: Added `"test": "node --test src/tests/*.test.js"` to `lakshya-admin/server/package.json` using Node's built-in `node:test` runner (zero new npm dependencies, `package-lock.json` untouched).

