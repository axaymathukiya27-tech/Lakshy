# Public Website & Admin Integration Audit (A09)

## 1. Current Integration State
- **Shared Database, Disconnected Truth**: Both `lakshya/server` and `lakshya-admin/server` connect to the same MongoDB instance, but **events** (the core domain entity) are served to the public from static `lakshya/server/src/config/events.json` while admin edits write to MongoDB `events`.
- **Core Team**: `lakshya/server` reads/writes `coreTeam.json`; `lakshya-admin` has no Core Team UI.
- **Sponsors, Timeline, FAQs, Hero, About, Rulebooks**: 100% hardcoded in `lakshya/client` — zero admin integration.
- **Cache & Stale Content**: `Events.jsx` appends `?t=...` cache-buster, but `events.json` is static until redeployed. No preview, draft, or rollback mechanisms exist.

## 2. Recommended Target Architecture (CMS & Parallel Realism Ready)
1. **Single Source of Truth**: Migrate `events.json`, `coreTeam.json`, `accommodation.json`, `rules.json`, sponsors, FAQs, and site settings into MongoDB collections with an `edition` key (e.g., `2026`, `2027`).
2. **Draft / Preview / Publish Workflow**:
   - Add `status: 'draft' | 'published' | 'archived'`, `version: Number`, and `publishedAt: Date` to CMS-managed models (`Event`, `SiteConfig`, `Sponsor`, `FAQ`, `ScheduleItem`).
   - Public API (`lakshya/server`) serves only `status: 'published'` (with optional short-lived cache + admin-triggered invalidation).
   - Preview mode: Admin generates a signed short-lived preview token (`?previewToken=...`) that lets the Parallel Realism public frontend fetch `draft` content safely.
3. **Version History & Rollback**: Store immutable snapshots in a `ContentRevision` collection on each publish, enabling 1-click rollback without redeployment.

