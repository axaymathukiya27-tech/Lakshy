# 09 — 3D Artistic Direction, Performance & Feasibility

## 1. Selective 3D Allocation (PR-02, PR-05)
- **Genuine 3D (`SceneStage` via `three` `^0.183.2`):** Architectural monoliths, CAD wireframe transitions, stepped aperture frames, directional/spot lighting, soft shadows, and camera framing across scenes.
- **Optimized CSS / SVG / Static Media:** Editorial typography, hairline grids, event catalogue lists, transactional forms (Login, Checkout, Profile), and Admin/Coordinator tables.

## 2. Addressing Phase 00 Bottlenecks
- Eliminates dual 2D Canvas loops (`SceneBackground` + `Particles`) and `Particles.jsx` resize RAF leak.
- Replaces ~6.8 MB unoptimized images with WebP/AVIF + responsive `srcset`.
- Enforces `prefers-reduced-motion: reduce` and WebGL-unavailable static/CSS fallback.

## 3. Future Performance Budgets (Targets for Implementation Phases)

| Metric | Target Budget |
|---|---|
| Initial JS Bundle (gzipped, public) | `<= 180 KB` (excluding lazy `three` / `jsPDF` chunks) |
| Critical Hero Assets | `<= 350 KB` |
| 3D Model Payload (`.glb` Draco/Meshopt) | `<= 400 KB` total |
| Texture Memory / Size | `<= 512×512` procedural or compressed KTX2/WebP |
| Active Draw Calls | `<= 30` Desktop / `<= 15` Mobile |
| Frame Rate | `60 fps` Desktop / `>= 30 fps` Mobile (auto-tiering) |
| Core Web Vitals | `LCP <= 2.2s`, `CLS <= 0.05`, `INP <= 200ms` |

