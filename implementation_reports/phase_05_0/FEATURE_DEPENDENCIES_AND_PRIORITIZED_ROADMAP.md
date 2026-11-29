# Feature Dependencies and Prioritized Roadmap
**Phase 05-0 — Dependency Graph, Prioritization & Phased Execution Plan**

---

## 1. Architectural Dependency Graph

```
[Phase 05A: Foundation, P0 Fixes & Titanium Shell]
   ├── P0: Fix AuditLog vs PaymentAuditLog endpoint + Coordinator Participants search bug
   ├── P0: Align Team/TeamMember schema & port teamConsistency.service.js (ISS-012)
   ├── P0: Titanium & Ice Design System + Spatial Shell + Real-Data 6-Panel Command Centre
   └── P0: Route-level React.lazy code splitting + useDebouncedValue + DB indexes (Transaction/Ticket/Registration)
          │
          ▼
[Phase 05B: Edition Model, Media Library & Festival Manager]
   ├── P1: Edition schema + Edition cloning (deep-copy config/events, zero transactional copy)
   ├── P1: MediaAsset library (public vs private separation, usage tracking, safe delete)
   ├── P1: Upgraded Event Editor (schedule/rounds, rulebook media picker, post-registration price/capacity guards)
   └── P1: Consolidate static vs DB event data (ISS-006)
          │
          ▼
[Phase 05C: Website Studio & Parallel Realism CMS]
   ├── P1: SiteConfig, Sponsor, FAQ, ScheduleItem, ContentRevision models
   ├── P1: Website Studio (Draft -> Validate -> Preview ?previewToken -> Publish -> Rollback)
   ├── P1: Unified public GET /api/public/site-bundle consumed by both Parallel Realism worlds
   └── P1: Content Editor RBAC role + Website Status live thumbnail on Command Centre
          │
          ▼
[Phase 05D: Operational, Financial & Communications Completeness]
   ├── P1: Finance Centre (wire retry-fulfillment, guarded Razorpay refund execution/records, revenue-stats)
   ├── P1: Participant & Ops (wire resend-email, ticket search fallback, remove 800ms scan delay, issued certs list)
   ├── P1: Comms & Analytics (wire bulk-email retry/cancel, dynamic sender identities, sanitize HTML preview, merge EventInsights)
   └── P2/P3: Saved filter views, bulk table actions, scheduled communications, N+1 batch import optimization
```

---

## 2. Prioritized Feature Breakdown

| Feature | Status | User Value | Priority | Frontend Req | Backend Req | DB Req | Dependencies | Complexity | Risks | Phase | Acceptance Criteria |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **Admin `AuditLog` Viewer** | `BROKEN` | Restores visibility of destructive/admin actions | **P0** | Two tabs on `/audit-logs` (`Admin Activity` + `Payment Webhooks`) | Separate `GET /api/audit-logs/admin` querying `AuditLog` | Existing `AuditLog` | None | Low | Redaction of sensitive fields | **05A** | Superadmin sees both admin actions and payment webhooks. |
| **Coordinator Search & Double-Fetch Fix** | `BROKEN` | Unblocks event-day participant lookup | **P0** | Pass `search` param + debounce + remove duplicate `useEffect` | Verify `registrationController.getAll` `search` filter | Existing `Registration` | None | Low | None | **05A** | Typing in Coordinator Participants filters results in 1 debounced call. |
| **Team Consistency Integration (`ISS-012`)** | `MISSING` | Prevents `confirmedMemberCount` drift across repos | **P0** | Surface team member count validation | Port `teamConsistency.service.js`; integrate in `teamService`, `registrationService`, `orderService`, `hackathonService` | Align `Team.confirmedMemberCount` & `TeamMember.status` | Shared contract check with `lakshya` | Medium | Existing prod data migration compatibility | **05A** | Admin mutations keep `confirmedMemberCount` consistent with `lakshya`. |
| **Titanium Shell + Real Command Centre** | `PARTIAL` | Delivers approved UI + single-pass real KPIs + `Ctrl+K` | **P0** | Port `glass.css`, `SpatialEnvironment`, `.top`, `.dock`, 6-panel `CommandCentre`, `<Link>` in Recon modal, remove dead buttons | Enrich `/analytics/dashboard` or unified summary + missing `Transaction`/`Ticket`/`Registration` indexes | Indexes on `Transaction`, `Ticket`, `Registration` | None | Medium | Mobile glass blur perf | **05A** | All 6 panels show live DB data; 0 dead buttons; `React.lazy` cuts initial bundle. |
| **Festival Edition Model & Cloning** | `MISSING` | Multi-year reuse without wiping past editions | **P0/P1** | Edition switcher in `.top` + Edition manager in Festival Manager | `GET/POST /api/editions`, `POST /api/editions/:id/clone`, `editionId` scoping | `Edition` model + `editionId` on `Event`, `Registration`, `Order`, `Ticket` | 05A | High | Backfilling existing 2026 records with default `editionId` | **05B** | Cloning 2026 creates 2027 `draft` with events/config and 0 registrations. |
| **Media Library (Public/Private)** | `MISSING` | Safe asset management without exposing PII (`ISS-004`) | **P1** | Media Library workspace + reusable Asset Picker modal | `GET/POST/DELETE /api/media`, reference check before delete | `MediaAsset` collection | 05A | Medium | Storage path/bucket configuration | **05B** | Public assets served safely; private imports blocked from public URLs. |
| **Upgraded Event Editor (`ISS-006`)** | `PARTIAL` | Safe fee/capacity edits + schedule/rulebook management | **P1** | Sectioned editor + post-registration warning banner | Price/capacity guard check + snapshot preservation | `Event` + `editionId` + `rulebookMediaId` | Edition + Media | Medium | Breaking live registration pricing | **05B** | Live event fee edits warn admin and preserve historical `Order.itemsSnapshot`. |
| **Website Studio & Parallel Realism CMS** | `MISSING` | Manage Hero, Sponsors, FAQs, Schedules, Rules without deploys | **P1** | 6-module Website Studio + Preview iframe (`?previewToken`) + Rollback UI | `/api/studio/{draft,publish,rollback}` + `/api/public/site-bundle` | `SiteConfig`, `Sponsor`, `FAQ`, `ScheduleItem`, `ContentRevision` | Edition + Media | High | Public site dual-reality sync | **05C** | Both Parallel Realism worlds render published CMS + rollback works in 1 click. |
| **Finance & Ops Endpoint Wiring** | `BACKEND ONLY` / `PARTIAL` | Unlocks `retry-fulfillment`, `resend-email`, `mail retry/cancel`, `certificates` list, `tickets/search` | **P1** | Wire buttons in `OrderDetail`, `RegistrationDetail`, `BulkEmailJobDetail`, `Certificates`, `QRScanner` | Add `readOnlyAdmin`+`auditLog` on `attendance` & `alumni`; Razorpay refund API integration | Existing models | 05A | Medium | Financial refund authorization | **05D** | Every backend-only operational action is safely accessible in UI with audit logs. |
| **Saved Views & Bulk Table Actions** | `MISSING` | Speeds up high-volume participant/order triage | **P2** | Filter presets + multi-select checkboxes | Bulk action endpoints where needed | Optional `SavedView` | 05A–05D | Medium | Partial-batch failure handling | **05D+** | Bulk actions report per-row success/failure cleanly. |

