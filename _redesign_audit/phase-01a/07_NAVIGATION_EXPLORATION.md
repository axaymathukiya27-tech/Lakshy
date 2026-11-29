# 07 — Navigation Concepts Exploration

Addressing Phase 00 findings (removed `h-screen overflow-hidden` scroll-jacking, removed mobile bottom-nav overlap, fixed `36×36px` undersized touch targets):

## Concept N1 — Architectural Top Bar + Mobile Safe Dock (Recommended)
- **Desktop:** Minimal top architectural header (`<=64px` height) with numbered discipline links (`01 Home`, `02 Events`, `03 Schedule`, `04 Sponsors`, `05 Team`, `06 FAQs`) + right-aligned `Cart` / `Profile` / `Accommodation` triggers.
- **Mobile (`<768px`):** Top compact bar (`Lakshya 26` + `Cart` + `Login/Profile`) paired with a bottom safe-area dock (`>=44×44px` touch targets) where page content has explicit `pb-24` clearance so **no CTA is ever covered**.
- **Deep Linking & History:** Full History API URL sync (`/events/:slug`, `/checkout`, `/profile`) with native Back/Forward support.

## Concept N2 — Spatial Index Drawer ("Command Atlas")
- Persistent single-line header (`LAKSHYA 26` + `INDEX` button + `CART` + `ACCOUNT`). Clicking `INDEX` opens a full-screen architectural grid overlay showing all 7 scenes + utility pages (Accommodation, Alumni, Rulebook) with keyboard `Esc` and arrow-key navigation.

## Concept N3 — Horizon Scrubber (Scroll-Synchronized)
- Natural vertical page flow (no `wheel` interception) with a thin horizontal/vertical spatial progress indicator and quick-jump anchors.

*All three concepts avoid public-facing sidebars (PR-13) and ensure direct 1-click access to Events, Login, Cart, and Profile (PR-15).*

