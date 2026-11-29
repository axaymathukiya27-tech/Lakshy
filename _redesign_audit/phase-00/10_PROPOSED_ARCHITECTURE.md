# 10 — Proposed Future Architecture (Parallel Realism)

*(Architectural blueprint only — no visual tokens, typography, or creative direction finalized in Phase 00.)*

---

## 1. Core Architectural Separation (`lakshya/client`)
1. **Decouple State from Presentation in `App.jsx`:**
   - Extract `AuthProvider`, `CartProvider`, `PortalStatusProvider`, and `Router/OverlayManager` out of the 956-line `App.jsx` so UI shell & 3D scenes never own business logic.
2. **Replace Dual-Canvas & Era System:**
   - Remove `SCENE_ERAS`, `heritage`/`transformation`/`modern` tokens, `SceneBackground.jsx`, `Particles.jsx`, `dotted-surface.jsx`, and `InteractiveBackground.jsx`.
   - Introduce a single **Global Parallel Realism Theme System** via CSS custom properties + Tailwind tokens, applied consistently across Public and Admin portals.

---

## 2. Modular Genuine 3D Infrastructure (PR-02, PR-05, PR-12, PR-14)
- **Single Persistent WebGL Canvas (`SceneStage`):** One shared Three.js `WebGLRenderer` mounted at the app shell level rather than per-page canvases.
- **Device-Aware Quality Tiering (`QualityManager`):**
  - Tiers (`high` / `medium` / `low` / `fallback`) based on GPU/viewport/DPR (`Math.min(window.devicePixelRatio, 2)` on desktop, `1–1.5` on mobile) and live FPS monitoring.
- **Adaptive Camera Rig (`CameraDirector`):**
  - Responds to scene transitions, pointer parallax (fine pointer), touch/gyro/scroll (coarse pointer), and aspect ratio (`320px` portrait through `3440×1440` ultrawide & `3840×2160` 4K).
- **WebGL Fallback & Reduced Motion:**
  - `webglcontextlost` recovery + static/CSS architectural fallback when WebGL is unavailable or `prefers-reduced-motion: reduce` is active.
- **Strict Disposal:** Centralized geometry/material/texture disposal registry on scene unmount.

---

## 3. Navigation, Layout & Accessibility Primitives
- **Non-Overlapping Navigation & Safe Areas:** Responsive navigation rail/dock with `>= 44×44px` touch targets, `env(safe-area-inset-*)` padding, and explicit z-index hierarchy (`canvas: 0`, `content: 10`, `hud/nav: 30`, `overlays/modals: 50`, `toasts: 70`).
- **Natural + Spatial Scroll:** Eliminate `h-screen overflow-hidden` traps on mobile/landscape; allow natural scrolling inside content layers while keeping 3D depth synchronized.
- **Asset Pipeline:** Convert `principal.jpg`, `logo.png`, `ldce1-3.jpg`, and `razorpay-icon.png` to WebP/AVIF with responsive `srcset` and lazy loading.

