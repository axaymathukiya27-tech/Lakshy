# Permission and API Contract Blueprint (Phase 03)
- **Roles**: `superadmin`, `admin`, `coordinator` (event-scoped), `content_editor` (Website Studio drafts), `finance_viewer`. Enforced on backend via `protect` + `authorize` + `requireEventScope`.
- **Proposed APIs**:
  - `GET /api/public/site-bundle?edition=...&previewToken=...`
  - `GET/PUT /api/studio/draft`, `POST /api/studio/publish`, `POST /api/studio/rollback/:version`
  - `GET/POST /api/editions`, `POST /api/editions/:id/clone`
  - `GET/POST/DELETE /api/media`

