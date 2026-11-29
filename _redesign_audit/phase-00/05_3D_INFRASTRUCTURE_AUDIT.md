# 05 — Genuine 3D & Canvas Infrastructure Audit

## 1. Existing 3D / WebGL / Canvas Inventory

| Component | File Path | Rendering Tech | Active Usage | Status / Assessment |
|---|---|---|---|---|
| **DottedSurface** | `src/components/ui/dotted-surface.jsx` | Three.js (`THREE.Scene`, `PerspectiveCamera`, `WebGLRenderer`, `Points`) | **Unused** (not imported anywhere) | Previous-theme/experimental wave grid (`70×70 = 4,900` points) |
| **InteractiveBackground** | `src/components/InteractiveBackground.jsx` | Raw WebGL1 GLSL Fragment Shader (2D Simplex Noise) | **Unused** (not imported anywhere) | `era` prop ignored; hardcoded color `[0.9, 0.9, 1.0]` |
| **SceneBackground** | `src/components/SceneBackground.jsx` | 2D Canvas (`getContext('2d')`) + CSS blur blobs + scanline | **Active** globally in `App.jsx` | Runs continuous `requestAnimationFrame` (70 desktop / 30 mobile particles) |
| **Particles** | `src/components/Particles.jsx` | 2D Canvas (`getContext('2d')`) | **Active** in `Hero`, `About`, `FAQs`, `Sponsorship`, `Team` | Runs **on top of** `SceneBackground` (duplicate RAF loops) |

---

## 2. Technical Evaluation & Risks

1. **No Genuine 3D Currently Active:**
   - Despite `three` `^0.183.2` being installed in `lakshya/client/package.json`, **zero Three.js scenes are rendered in production routes**. All live backgrounds are 2D Canvas particle loops + CSS gradients.
2. **Memory Leaks & Animation Loop Bugs:**
   - `dotted-surface.jsx`: `sceneRef.current.animationId` captures only the initial `requestAnimationFrame` ID (line 137), while `animate()` reassigns the local `animationId` variable — so `cancelAnimationFrame(sceneRef.current.animationId)` on unmount fails to stop the loop. Also creates `4,900` CPU-updated vertices per frame without `devicePixelRatio` capping (capped at 1.5–2 is standard; uncapped on 3x mobile/4K).
   - `Particles.jsx`: `handleResize()` calls `animate()` directly (line 108), spawning an **extra concurrent `requestAnimationFrame` loop** on every window resize event without cancelling the previous one! Additionally, when `simple=false`, it runs an $O(N^2)$ pair-wise distance check (`100 × 99 / 2 = 4,950` checks/frame on desktop).
   - `InteractiveBackground.jsx`: Does not dispose WebGL shaders, program, or vertex buffer on unmount; does not handle `webglcontextlost` or `devicePixelRatio`.
3. **Multiple Canvas Instances:**
   - On `Hero`, `About`, `FAQs`, `Sponsorship`, and `Team`, both `SceneBackground` (1 canvas) and `Particles` (1 canvas) run simultaneously.
4. **Missing Safeguards (Required by PR-05, PR-11, PR-12):**
   - **No WebGL Fallback:** Neither `DottedSurface` nor `InteractiveBackground` renders a graceful CSS/DOM fallback when WebGL is unavailable or context is lost.
   - **No Adaptive Quality:** No FPS monitoring, DPR capping, or GPU tiering.
   - **No Reduced-Motion Support:** Canvas loops ignore `prefers-reduced-motion: reduce`.
   - **No GLTF/GLB, Lighting, Shadows, or Post-Processing:** Zero 3D models, PBR materials, shadow maps, or `EffectComposer` pipelines exist today.

---

## 3. Reusability Verdict
- **Reusable:** `three` `^0.183.2` dependency; `useRAFThrottle` pattern in `Events.jsx`.
- **Replace Completely:** `SceneBackground.jsx`, `Particles.jsx`, `dotted-surface.jsx`, `InteractiveBackground.jsx` — replace with a single unified, device-aware, WebGL-guarded Three.js Canvas manager for Parallel Realism.

