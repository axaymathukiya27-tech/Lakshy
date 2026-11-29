# Upload Security Review (REVIEW-05)
- **`coreMembers.routes.js`**: `authenticate` + `requireAdmin` execute before `handleUpload`.
- **Error Classification**: >2 MB returns `413`; unsupported extension / missing file returns `400`; malformed spreadsheet in `coreMember.controller.js` returns `400`.
- **Observation**: Extension filtering is first-line validation only (not magic-byte inspection).

