# Migration and Implementation Roadmap (Phase 03)
1. **Phase 03A (Shared Schema & Edition Foundation)**: Introduce `Edition`, `SiteConfig`, `Sponsor`, `FAQ`, `ScheduleItem`, `MediaAsset`, `ContentRevision` models; dry-run migration of `events.json`, `coreTeam.json`, `rules.json`, and `accommodation.json` preserving existing `_id` and `slug` values.
2. **Phase 04 (Global Admin Design System & Lakshya Control)**: Build design system primitives and 10 workspaces.
3. **Phase 05 (Website Studio & Parallel Realism Integration)**: Launch structured CMS, preview mode, and Parallel Realism public frontend.
- **Deferred Maintenance**: `lakshya/client` 75 ESLint `no-unused-vars` errors, 22 legacy mock-copy pricing tests, and live browser/responsive verification remain tracked for Phase 04/05.

