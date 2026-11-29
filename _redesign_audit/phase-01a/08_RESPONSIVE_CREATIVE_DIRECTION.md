# 08 — Multi-Device Responsive Creative Direction

Covers all 9 required exploration viewports (`320×568`, `390×844`, `844×390`, `768×1024`, `1024×768`, `1366×768`, `1920×1080`, `3440×1440`, `3840×2160`) — see `wireframes/responsive_wireframes.md` and `screenshots/concept_*_mobile_landing_390x844.png`.

| Viewport Class | Composition & Density | Typography & Touch Targets | 3D Camera & Quality Adaptation |
|---|---|---|---|
| **Small Mobile (`320×568`)** | Single-column, generous vertical flow, `pb-24` bottom clearance | `clamp(2.2rem, 6vw, ...)` display; all buttons `>=44×44px` | Static or low-tier (`DPR <= 1.25`), `FOV 55°`, camera pulled back |
| **Standard Mobile (`390×844`)** | 3D focal geometry in upper 40%, editorial copy & CTA in lower 60% | `16px` body minimum, no overlapping banners | `DPR <= 1.5`, shadows simplified/disabled on low FPS |
| **Mobile Landscape (`844×390`)** | Compact 2-column split, natural vertical scroll unlocked | Condensed header (`48px`), side-by-side CTA | `FOV 42°`, camera offset right (`x + 1.5`) |
| **Tablet (`768×1024`, `1024×768`)** | 2-column editorial grid; 2-up Events grid | `44×44px` touch targets retained | Medium tier (`DPR <= 1.5`), soft shadows enabled |
| **Laptop (`1366×768`) & Desktop (`1920×1080`)** | Asymmetric 60/40 split; 3-up Events grid | Full typographic scale + fine-pointer parallax | High tier (`DPR <= 2`), full directional shadows |
| **Ultrawide (`3440×1440`) & 4K (`3840×2160`)** | Content max-width `1440px` anchored left/center; 3D environment expands edge-to-edge | Capped line length (`45ch–60ch`) | Wider camera framing (`FOV 40°`), `DPR` capped at `2.0` (never `3.0+` at 4K) |

**WebGL-Unavailable & Reduced-Motion Fallback:** CSS architectural gradients + crisp SVG structural elevation lines matching each concept's exact palette; `prefers-reduced-motion: reduce` freezes 3D rotation/parallax and disables staggered reveals.

