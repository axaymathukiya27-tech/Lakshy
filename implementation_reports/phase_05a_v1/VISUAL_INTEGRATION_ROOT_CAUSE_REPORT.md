# Visual Integration Root-Cause Report
**Phase 05A-V1 — Why Phase 05A Appeared as a Conventional Dark Dashboard**

---

## 1. Root Causes Identified Through Source & Computed-Style Inspection

1. **CSS Stacking-Context Occlusion of `<SpatialEnvironment />`** (`client/src/index.css` & `client/src/design-system/titanium.css`):
   - `index.css` set `html, body { background-color: var(--ti-abyss); }` without `body { isolation: isolate; }`.
   - Because `.ti-environment` had `z-index: -1` inside `body`, without `isolation: isolate` on `body`, the environment layer painted **behind** `body`'s opaque `#050a12` background and became completely invisible.
   - **Fix**: Added `isolation: isolate;` to `body` (matching the prototype's `glass.css`), removed the opaque `html` background override, and restored full directional atmospheric gradients, architectural planes, orbital glow, and horizon sheen.
2. **Missing Dual-Gradient & Specular Glass Material Techniques** (`titanium.css` & `index.css`):
   - `.glass-card`, `.card`, and `.ti-glass-*` surfaces lacked `::before` radial ice-blue edge highlights, `::after` 1px top specular light bars, and translucent `padding-box`/`border-box` dual-gradient borders (`95%` opacity masked any background transmission).
   - **Fix**: Restored prototype-grade dual-gradient `padding-box` / `border-box` materials across `.ti-glass-primary`, `.ti-glass-analytics`, `.ti-glass-data`, `.ti-glass-top`, `.ti-glass-dock`, `.ti-glass-dialog`, `.glass-card`, and `.card`.
3. **Hardcoded Legacy Opaque & Purple Utilities Across 36 Page/Component Files**:
   - Pages still contained hardcoded `bg-[#0F1117]`, `bg-[#1A1D27]`, `bg-[#1E2130]`, `border-[#2E3348]`, `bg-slate-900`, `bg-slate-950`, `text-slate-500/600/700`, `indigo-*`, `#6366f1`, and `#8b5cf6`.
   - **Fix**: Systematically migrated 36 files to Titanium & Ice translucent surfaces, Ice/Arctic accents, and WCAG-readable secondary text (`text-slate-300`/`text-sky-200`).
4. **Unbalanced Dashboard Grid & Legacy Chart.js Styling** (`admin/pages/Dashboard.jsx`, `EventInsights.jsx`):
   - `transactionStats` rendered a 4-column grid even when `canViewPaymentFailures` was false (leaving 3 empty columns), and Chart.js datasets used `#6366f1`/`#8b5cf6` with `#64748b` ticks.
   - **Fix**: Centralized Chart.js palette, gridlines, ticks, and glass tooltips in `src/design-system/chartTheme.js` and balanced the `transactionStats` grid dynamically.
5. **CSS Grid Implicit Row Stretch on Sparse Pages** (`titanium.css`):
   - Discovered during 05A-V1 screenshot inspection of `15_coordinator_dashboard.png`: `.ti-shell` (`min-height: 100vh`) lacked `grid-template-rows: auto minmax(0, 1fr)`, stretching `.ti-top` vertically on short pages.
   - **Fix**: Added `grid-template-rows: auto minmax(0, 1fr);` to `.ti-shell`.

