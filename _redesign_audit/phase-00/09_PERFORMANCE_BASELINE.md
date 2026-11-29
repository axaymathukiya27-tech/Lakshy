# 09 — Performance Baseline

**Measurement Environment:** Live Vite Dev Server (`http://localhost:5173/home`) under Playwright Chromium (local machine, unthrottled).  
*Note: Dev server measurements include unbundled Vite ESM modules (`250` requests, `~3.56 MB` JS transfer). Production `vite build` output was not generated to preserve read-only compliance.*

---

## 1. Measured Browser Metrics (`/home`)

| Metric | Desktop (`1920×1080`) | Mobile-Emulated (`375×812`, Touch) |
|---|---|---|
| **DOMContentLoaded** | `1723 ms` | `1606 ms` |
| **Load Event End** | `1725 ms` | `1609 ms` |
| **Wall-Clock Load + Settle** | `3231 ms` | `3119 ms` |
| **Largest Contentful Paint (LCP)** | `2436 ms` | `2364 ms` |
| **Cumulative Layout Shift (CLS)** | `0.0006` | `0` |
| **Resource Count (Dev ESM)** | `250` | `250` |
| **Total / JS Transfer (Dev ESM)** | `3563 KB` | `3565 KB` |

---

## 2. Observed Bottlenecks & Resource Risks

1. **Duplicate 2D Canvas Loops:** Every major scene (`Hero`, `About`, `FAQs`, `Sponsorship`, `Team`) mounts `<Particles />` on top of `<SceneBackground />`, running two independent `requestAnimationFrame` loops simultaneously.
2. **Resize Loop Leak in `Particles.jsx`:** Calling `animate()` inside `handleResize` creates an additional uncancelled `requestAnimationFrame` loop on every resize.
3. **Oversized Unoptimized Media Assets:** `principal.jpg` (`2.88 MB`), `logo.png` (`2.13 MB`), `ldce2.jpg` (`609 KB`), `razorpay-icon.png` (`520 KB`), `ldce3.jpg` (`442 KB`), `ldce1.jpg` (`264 KB`) — totaling **~6.8 MB** for just 6 static images.
4. **Layout Thrashing in `Events.jsx`:** `EventCard` queries `getBoundingClientRect()` on scroll/resize to compute `dynamicEra` (disabled on `<768px`, active on desktop).
5. **External Font Network Dependency:** Google Fonts (`fonts.gstatic.com`) experienced `net::ERR_ABORTED` on rapid mobile viewport transitions (`320×568`, `390×844`).
6. **Admin 404 Console Error:** Admin portal logged `404 (Not Found)` on `/favicon.ico` / missing resource during session.

