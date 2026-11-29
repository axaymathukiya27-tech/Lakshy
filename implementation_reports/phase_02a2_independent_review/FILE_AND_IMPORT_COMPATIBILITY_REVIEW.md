# File and Import Compatibility Review — Phase 02A.2

**Source:** Independent source-level compatibility review of the Phase 02A.2 file-access and hackathon-import changes.

---

## 1. ISS-004 — Public `/uploads` Static Mount Removal

- **File:** `server/src/app.js`
- **Change:** Removed `app.use('/uploads', express.static(...))` and replaced with explanatory comment.

**Compatibility analysis:**
- The admin client (`client/`) contains no `/uploads` asset URL references in source (`src/`, `admin/`, `coordinator/`, `public/`). The only `/uploads` occurrence is the Vite dev proxy target (`client/vite.config.js` line 27: `'/uploads': 'http://localhost:5000'`), which is a proxy route and not an asset dependency.
- File downloads observed in the client are API/blob-driven (e.g., `link.download` for CSV/XLSX exports), not static `/uploads` asset fetches.
- Backend now serves hackathon spreadsheets only via authenticated, password-gated API endpoints:
  - `POST /api/hackathon/import` (multer upload)
  - `POST /api/hackathon/import-parse` (multer upload)
  - `POST /api/hackathon/import-validate` (`verifyAdminPassword` + safe path)
  - `POST /api/hackathon/import-execute` (`verifyAdminPassword` + safe path)

**Conclusion:** Removing the public static mount is compatible with the admin frontend; no existing frontend asset references were found to depend on it.

## 2. ISS-005 — Hackathon Import Path Traversal Protection

- **File:** `server/src/controllers/hackathonController.js`
- **Change:** Replaced `path.join(__dirname, '..', '..', 'uploads', 'hackathon', fileName)` with `resolveSafeHackathonPath(fileName)`.

**Safety logic (source-verified):**
- Rejects non-string/missing `fileName` (AppError 400).
- `path.basename` normalization; rejects if `safeName !== fileName` or contains `..`.
- `path.resolve(baseDir, safeName)` + containment check (`resolved.startsWith(baseDir + path.sep)`).

**DEFECT (see IMPLEMENTATION_ACCEPTANCE_REVIEW.md):** `AppError` is not imported in this controller → intended 400 behavior cannot be executed; results in a generic 500 via the error handler.

**File-type validation (source-verified):**
- `server/src/middleware/uploadSpreadsheet.js`: allows `.xlsx`, `.xls`, `.csv`; 10 MB limit.

## 3. Compatibility Summary

| Area | Status |
|---|---|
| Public `/uploads` removal | Compatible (no frontend asset dependencies found) |
| Hackathon import traversal guard | **Incomplete** — missing `AppError` import (functional defect) |
| Hackathon import file types | Compatible (xlsx/xls/csv allowed) |
| Hackathon import size limit | Compatible (10 MB) |

---
