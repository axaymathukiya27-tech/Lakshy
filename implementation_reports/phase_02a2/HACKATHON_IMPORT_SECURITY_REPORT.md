# Hackathon Import Security Report (Phase 02A.2)
- **ISS-005 (`controllers/hackathonController.js`)**: Added `resolveSafeHackathonPath(fileName)` using `path.basename` + `path.resolve` containment check inside `uploads/hackathon`, rejecting traversal attempts with HTTP `400`.

