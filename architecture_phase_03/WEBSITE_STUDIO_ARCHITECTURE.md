# Website Studio Architecture (Phase 03)
Structured CMS inside `lakshya-admin` with 6 modules:
1. **Brand & Appearance**: Logos, typography, approved color tokens, OG/social assets.
2. **Website Structure**: Navigation items, footer links, section visibility & order.
3. **Dynamic Content**: Hero, About, Countdown, Sponsors, FAQs, Announcements, Team, Accommodation.
4. **Publishing**: `draft` -> validation -> `preview` (`?previewToken=...`) -> `published` -> `ContentRevision` snapshot for 1-click rollback + optimistic concurrency (`version` field).
5. **Media Library**: Centralized `MediaAsset` metadata, public/private separation, reference tracking before deletion.
6. **Preview**: Responsive viewport switcher (`360px`–`1920px`) + Parallel Realism world toggle.

