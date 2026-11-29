# Private File Access Report (Phase 02A.2)
- **ISS-004 (`app.js`)**: Removed the public `app.use('/uploads', express.static(...))` mount so `uploads/hackathon/*` spreadsheets containing participant PII are no longer publicly downloadable.

