# Lakshya 3.0 — Focused V3 visual enhancement plan

**Status: planning only.** No production source, database, Git state, configuration or deployment has been changed. The rejected Phase 06 scroll prototype is preserved only as reference and is not integrated anywhere.

## Locked architecture

The interaction architecture is not open for redesign. Every V3 change must refine the existing continuous 3D application in place.

Preserve without behavioural change:

- Single `THREE.WebGLRenderer`, single `THREE.Scene`, single `THREE.PerspectiveCamera`, progressive initialization, PMREM warm-up, shader precompilation, warm queue, dynamic import boundary.
- State machine in `Lakshya3Scene.js`: `ENTRANCE`, `ABOVE_READY`, `BELOW_PREPARING`, `TRANSITION_TO_BELOW`, `BELOW_READY`, `TRANSITION_TO_ABOVE`, `RECOVERY`.
- Callback contracts of `initLakshya3Scene`: `onPhase`, `onReady`, `onReality`, `onSwitch`, `onDepth`, `onEntrance`, `onContextLost`, `onError`; and `controller.skip/request/dispose`.
- Verification hooks and DOM state: `main[data-l3-ready]`, `data-l3-reality`, `data-l3-state`, `[data-l3-below="ready"]`, `.l3-skip`, `.l3-hold`, `.l3-loading.is-out`, `[aria-label="Dimension switcher"] button`.
- Intro persistence through `lakshya3_intro_seen_v1`.
- Registration chain: `Lakshya3Landing.jsx` → `InterestModal.jsx` → `interestValidation.js` → existing API. Field names, validation, focus management, `reality` submission, backend persistence and admin registration management remain unchanged.
- Crossing contract in `crossing.js`: `LENS`, dual-medium renders, `renderMedium`, `compileTargets`, `halfFloatTarget`, `dispose`.
- Quality governor tier names `hi` / `lo`, sampling order and thresholds.
- Export/API surfaces and disposal lists of every scene module.

The only objective is premium visual quality: cinematic lighting, convincing materials, spatially coherent architecture, deliberate camera composition and meaningful animation.

---

## V3.1 — Premium cinematic tunnel

### Existing files to modify
- `lakshya/client/src/lakshya3/tunnel.js`
  - `noiseTexture()`, `panelTexture()`, `createTunnelEnvScene()`, `createTunnel()`, `sweep()`, `ring()`, `stripSweep()`, section detail loops, gateway-adjacent shell, veil shader.
- `lakshya/client/src/lakshya3/Lakshya3Scene.js`
  - Visual-only values inside `stepEntrance()`: camera look blend, FOV curve, tremor and tunnel lamp/exposure handover.
- `lakshya/client/src/lakshya3/quality.js`
  - Gate any extra geometry or texture detail by existing tier.

### Existing functionality to preserve
- `WAYPOINTS`, `END_APPROACH`, spline construction, `frameAt()`, `dimsAt()`, `profile()`, `sectionAt()`.
- Five architectural sections, their proportions and the `access → gallery → vault → narrows → hall` sequence.
- `createTunnel()` return shape, `setDoors()`, `setVeil()`, `update()`, `dispose()`.
- Timeline from `entrance.js`: acceleration, `vmax`, braking, curvature yaw limit, hold at `L - 22`, door and veil distances.
- No clicks required; no navigation bar during the sequence; no extra route or page.

### Visual improvement required
- The current tunnel reads as a smooth procedural sweep with box ribs, flat panels and basic emissive strips. It needs material depth, edge definition, contact shadowing and a richer light response while retaining the same spline and speed.
- Replace the 128×128 grayscale bump noise and 2×2 panel albedo with coherent stone albedo/normal/roughness/AO sets. Correct the stale “4×2 cells” comment or make the texture actually 4×2.
- Give stone, titanium and bronze distinct maps; stop using stone panel albedo on metal. Reduce the current `bumpScale: 1.6` reliance in favour of normal + roughness variation.
- Add small bevels to rib extrusions (`ring()` currently uses `bevelEnabled: false`) and replace hard box fins with bevelled, merged detail geometry. Increase rib radial segments only on `hi`.
- Add restrained architectural detail to the existing merged `bake` buckets: shadow reveals, baseboards, narrow metal inlays and seam geometry. Do not simply add more objects.
- Strengthen `createTunnelEnvScene()` as a PMREM studio: warm overhead strip, cool side fill, warm bounce, bright gate panel and subtle floor bounce. No downloaded HDRI on the entrance path.
- Improve the veil shader: layered wave spectrum, warm sky haze, cooler refracted water below, sun bloom toward the portal centre and soft caustic shimmer. Keep `uAlpha` and `uTime` contracts.
- In `stepEntrance()`, refine only the visual feel of speed: reduce the `60 + 22 * min(1, v/72)` FOV ceiling if it looks too wide-angle, and refine camera tremor without altering position progress or event distances.

### Required 3D asset / material / lighting changes
- Compact tunnel-specific PBR maps: albedo, normal, roughness and AO, generated procedurally or pre-baked and registered for disposal.
- Authored/bevelled rib and reveal geometry merged into existing per-material buckets.
- PMREM-only studio environment; no extra runtime shadow-casting lights.
- If a local gateway light is required, create it with the fixed startup light set and drive intensity from existing handover values.

### Performance implications
- Shell and baked meshes are already `frustumCulled = false`; all added triangles are drawn even off-screen. Keep `hi` triangle growth within roughly 25–40% and `lo` near zero.
- Merge static detail by material; do not increase draw calls materially.
- Keep textures mipmapped and anisotropy-limited within the existing 128/256 environment budget.
- No extra render pass or post-processing in the tunnel.

### Visual acceptance criteria
- At `?intro=full&delayAbove=14000`, captures at `s/L > 0.5` and at gateway hold in 1920×1080 and 390×844 show no black gaps, shell seams, clipped camera geometry or missing far portal.
- Door leaves are fully closed at hold; warm-left / cool-right jamb contrast is visible.
- Light-strip continuity reads through at least two consecutive section transitions.
- Motion remains physically fast and smooth; no new click or skip is introduced.
- `verify_entrance.mjs` shows no new long tasks and no p95 frame-time regression greater than about 10%.

---

## V3.2 — Premium gateway and arrival

### Existing files to modify
- `lakshya/client/src/lakshya3/tunnel.js`
  - Gateway end wall, nested reveals, threshold sill, jamb slits, lintel inlay, `leaf()`, veil shader, `setDoors()` and `setVeil()`.
- `lakshya/client/src/lakshya3/Lakshya3Scene.js`
  - Visual blend variables in `stepEntrance()`: quaternion handover `wq`, fog/light/exposure handover `a`, `camLamp.intensity`, `toneMappingExposure`.
- `lakshya/client/src/lakshya3/Lakshya3Landing.jsx`
  - Existing entrance UI area only: `.l3-hold`, `.l3-skip`, loading state and arrival reveal.
- `lakshya/client/src/lakshya3/lakshya3.css`
  - Entrance CSS around `.l3-loading`, `.l3-loading.is-out`, `.l3-skip`, `.l3-hold`.

### Existing functionality to preserve
- `EVENTS` timing: `hold 22`, `doorsStart 22`, `doorsEnd 10`, `veilStart 13`, `veilEnd 4`, `aboveVisible 15`, lighting handover.
- `tauHold`, single `onEntrance({ phase: 'arrival' })`, `onReady()`, `onPhase({ phase: 'ready' })`.
- Above reveal at `sPath >= L - 15`; door/veil distances and skip behaviour.
- Loading overlay fade and repeat-visitor behaviour via localStorage.

### Visual improvement required
- Deepen the gateway: chamfered reveals, darker inner jambs, threshold shadow and a stronger but controlled warm/cool split.
- Make the aperture a clear compositional target: restrained outer wall, brighter interior, legible depth through all nested reveals.
- Refine `leaf()` with fine bronze edge detail and centre-seam falloff instead of flat basic-material slits.
- Replace the flat veil with a cinematic threshold: warm haze above, cool refractive water below, thinner brighter waterline and soft sun-source bloom.
- Smooth the handover so fog, sun, exposure and lamp never pop during `L - 14 → L + 3`.
- The UI arrival should feel coordinated with the camera settling. If a gate label is added, it must live inside the existing root and be driven only by existing entrance phase/progress. No new page, route, header or panel.

### Required 3D asset / material / lighting changes
- Gateway stone reveals use the V3.1 albedo/normal/roughness/AO family.
- Emissive jamb/lintel strips retain `MeshBasicMaterial` but gain surrounding baked gradient geometry or vertex tint so they appear to cast light.
- Fixed-count light approach only; never add a light at the hold point.

### Performance implications
- Gateway detail is close to camera; merge into existing gateway materials or draw calls will rise.
- Veil shader may use layered noise on one plane; no multi-pass bloom.
- Extra global lights increase every material's shader cost; prefer baked falloff.

### Visual acceptance criteria
- At hold, aperture is centred within about ±3% viewport width and the two leaves meet without a visible gap over roughly 2 px at 1920 width.
- Warm/cool jambs, threshold sill and lintel are visible at both desktop and portrait.
- Doors begin opening at `L - 22`, finish by `L - 10`; veil alpha reaches zero by `L - 4`.
- `data-l3-state` transitions `ENTRANCE → ABOVE_READY` without recovery and `arrival` fires once.
- Captured luminance across the handover is monotonic; no visible fog/light pop.
- `verify_entrance.mjs` timing tolerances remain within the current accepted range.

---

## V3.3 — Premium Above world and interface

### Existing files to modify
- `lakshya/client/src/lakshya3/architecture.js`
  - `addInstanced()`, `createHeadland()`, `HEADLANDS`, `makeSky()`, `buildAboveArchitecture()`, `addCliffs()`, `addFerns()`.
- `lakshya/client/src/lakshya3/assets.js`
  - `loadCriticalAssets()` materials/repeats, `loadDeferredAssets()`.
- `lakshya/client/src/lakshya3/sculpture.js`
  - `createRibbon()`, `buildSpireForm()`, `createMeridianAstrolabe()`.
- `lakshya/client/src/lakshya3/Lakshya3Scene.js`
  - `AIR` constants, `sunDir`, lights, `cameraConfig()`, Water setup, reflection wrapper, pointer/exposure values in `animate()`.
- `lakshya/client/src/lakshya3/Lakshya3Landing.jsx` and `lakshya3.css`
  - Existing `.l3-title`, `.l3-wordmark`, `.l3-cta`, `.l3-nav`, `.l3-scrim` only.

### Existing functionality to preserve
- Loggia left, spire centre, headlands behind; deferred cliff and fern insertion.
- `reflectionHidden` and `aboveOnly` lists; sky PMREM generation; water reflection wrapper.
- Physical sky as `scene.environment`; registration CTA and dimension switcher behaviour.
- Return shapes of `buildAboveArchitecture()`, `buildSpireForm()` and `createMeridianAstrolabe()`.

### Visual improvement required
- Fix `addInstanced()` z-scale bug: use `p.sz ?? sc`, not `p.sx`, for non-uniform dressing.
- Treat headlands as authored/eroded coastal landforms rather than generic fBm silhouettes, while keeping `HEADLANDS` centres so the hero composition survives.
- Dress the kit architecture with chamfered stone joints, authored UVs and baked contact darkening. Keep it instanced by material; do not add a global SSAO pass.
- Add restrained coastal shrubs/grass clusters as high-tier deferred alpha cards, registered in `reflectionHidden` and `aboveOnly`.
- Refine `makeSky()` for a clearer sun shape and warmer horizon scatter while preserving PMREM lighting.
- Use existing Water hooks for finer directional glitter, a darker petrol body and subtle shoreline breakup; keep governor-managed reflection cadence.
- Refine the spire ribbon cross-section with more segments and a small bevel; keep the ~8 m landmark silhouette and distinct titanium/bronze highlights.
- Typography polish inside existing selectors: tighter wordmark kerning, subtler letter stagger, better scrim under lower-left type, quieter CTA underline. No new panel.

### Required 3D asset / material / lighting changes
- Authored architectural kit pieces with UVs and AO; eroded terrain heightmap; scanned cliff dressing; limited alpha-card vegetation.
- AO/roughness variation maps for concrete, travertine, marble, titanium and bronze.
- Keep the `sunDir [24, 7.2, 12]` family unless measured composition requires a small retune.
- New textures must be added to the `textures` array for upload/disposal and to the asset manifest.

### Performance implications
- Keep new kit pieces instanced: one draw per material prototype.
- Tier terrain resolution; do not raise headland segments on `lo`.
- Vegetation deferred and alpha-tested only on `hi`; no new shadow casters.
- Draw-call median should stay within about +2 of baseline; p95 frame-time regression under 10%.

### Visual acceptance criteria
- `?closeup=arch`, `?closeup=material`, `?altview=1`: no visible texture tiling, no hard box-only edges, visible contact darkening at wall/ground joints.
- `?closeup=sculpture`: two ribbons remain distinct, metal highlights separate, silhouette remains landmark-scale.
- `?closeup=water`, `?closeup=depth`: shoreline and cliff reflections do not flicker or pop at governor refresh boundaries.
- All ten `verify_lakshya3.mjs` viewports keep spire and loggia visible with no wordmark/CTA overlap over the spire core.

---

## V3.4 — Premium Below world and interface

### Existing files to modify
- `lakshya/client/src/lakshya3/below.js`
  - `loadBelowAssets()`, `createSeabed()`, `buildBelow()` and placement loops.
- `lakshya/client/src/lakshya3/underwater.js`
  - `MEDIUM`, `CAUSTIC_GLSL`, `patchUnderwater()`, `createUnderside()`, `createUnderwaterDome()`, `createLightShafts()`, `createParticles()`, `createSeagrass()`.
- `lakshya/client/src/lakshya3/sculpture.js`
  - `createSubmergedSpire()`.
- `lakshya/client/src/lakshya3/crossing.js`
  - Composite shader only.
- `lakshya/client/src/lakshya3/Lakshya3Scene.js`
  - `WATER` constants, `applyMedium()`, `buildPath()`, `prepareBelow()`.
- `lakshya/client/src/lakshya3/lakshya3.css`
  - `.l3-below`, scrim, outlined wordmark, status and dialog treatments.

### Existing functionality to preserve
- Lazy `import('./below.js')` boundary and loading reports.
- `loadBelowAssets()` return shape and texture disposal.
- `buildBelow()` return shape `{ group, underside, dome, particles, disposables, update }`.
- `patchUnderwater()` gating through `MEDIUM.uSubmerged` with no runtime recompiles.
- `castShadow = receiveShadow = false` for Below; no shadow-map dependency.
- `createUnderside(waterNormals)` call and `WaterUnderside` name/visibility.
- Below button behaviour and `data-l3-below="ready"` hook.

### Visual improvement required
- Add sun-disc refraction and sampled sky colour into the Snell window; keep the existing call shape by accepting an optional sun direction.
- Upgrade caustics from sine-product stripes to layered flow / Voronoi-like patterns modulated by surface normal and depth; gate extra octaves by tier.
- Add baked contact darkening / AO to Below stone and plinth surfaces without enabling shadow maps.
- Improve seabed with authored dune/rock detail and coherent algae distribution; keep the processional path legible.
- Vary arch and pillar dressing with instanced variants while preserving placement.
- Give light shafts softer radial falloff, depth fade and dither, aligned to the same sun direction.
- Give particles size/depth-based opacity and a subtle bokeh-like falloff.
- Strengthen seagrass colour/height variance and terrain-following placement without raising `lo` counts.
- Refine crossing meniscus with chromatic separation, sun glint and more natural wave height while keeping `LENS = 0.55` and the dual-render approach.
- Refine Below UI: depth-separated outlined wordmark, quieter cyan accent, readable status contrast, no cyan wash over stone.

### Required 3D asset / material / lighting changes
- Below-specific albedo/AO maps alongside `seastone_normal` and `seastone_rough`.
- Optional caustic/sun cookie texture only if shader-generated caustics are insufficient.
- Keep the material family: muted limestone / sea stone, verdigris patina, pearl metal, one luminous core.
- Use emissive glow and a small additive halo rather than new shadowed lights.
- Keep `WATER.exposure`, fog and environment values as the grading anchor.

### Performance implications
- Extra assets stay inside `loadBelowAssets()` and disposal paths.
- Shader complexity in `patchUnderwater()` affects many materials; tier defines are mandatory.
- Keep particle/shaft/seagrass counts or raise only on `hi` with measured headroom.
- Do not raise `crossing.js` `SCALE`; crossing already renders twice.

### Visual acceptance criteria
- With `?reality=below`, captures of `b-arch`, `b-spire`, `b-caustics`, `b-surface`, `b-path`, `b-depth` and `altview=1` show a bright sky/sun region in the Snell window and deep petrol water outside it.
- Caustics visibly move across stone/seabed without stripe aliasing.
- Every terrace visibly bears on piers; no floating slabs or rocks.
- Below wordmark remains readable over bright stone and dark water, with small-text contrast at least 4.5:1.
- `verify_switching.mjs` cycles, rapid clicks, orientation changes, hidden tab and reduced motion all remain `ok: true`.

---

## V3.5 — Integrated responsive visual polish

### Existing files to modify
- `lakshya/client/src/lakshya3/Lakshya3Scene.js`
  - `cameraConfig()`, `buildPath()`, `applyLayout()`, FOV/pointer/exposure values in `animate()`.
- `lakshya/client/src/lakshya3/Lakshya3Landing.jsx`
  - Root dataset/classes and existing UI blocks only.
- `lakshya/client/src/lakshya3/lakshya3.css`
  - Existing responsive queries, scrim, title, navigator, status and dialog/input rules.
- `lakshya/client/src/lakshya3/InterestModal.jsx`
  - Visual treatment only.
- `lakshya/client/src/lakshya3/quality.js` and `crossing.js`
  - Quality gates and shader polish only.

### Existing functionality to preserve
- State machine, callbacks, URL verification hooks, localStorage, DOM attributes, registration chain and reduced-motion cut behaviour.
- Existing aspect-bucket structure in `cameraConfig()`; refine values rather than replacing the system.
- `buildPath()` derivation from the same Above/Below camera configs; `TRANSITION_MS` and tween retargeting.

### Visual improvement required
- Tune aspect buckets so portrait is an intentional architectural composition, not a cropped desktop one: Above keeps the spire clear of the upper-third wordmark; Below keeps the inverted spire and processional path visible under the outlined wordmark.
- Reduce the `6 * sin(π * p)` FOV bulge if it reads as a lens warp; preserve timing.
- Keep pointer drift subtle and repeatable for evidence captures.
- Apply a consistent filmic grade using existing exposure/material/scrim controls. Add fine grain inside the existing overlay layer if needed. No composer or LUT pass.
- Responsive CSS in place: replace the 7.8px kicker with a readable minimum or graceful abbreviation; prevent `.l3-status` overflow; refine navigator placement for notches and foldables; keep all tap targets at least 44px.
- Polish the interest dialog visually only: stronger survey-dossier header, current-reality context in the kicker, improved focus/error styling. Do not change fields, validation or submission.
- Ensure any gate labels from V3.2 hide correctly during verification captures and respect reduced motion.

### Required 3D asset / material / lighting changes
- No new global post-process stack. Per-reality grade stays in `AIR`, `WATER`, `TUNNEL`, exposure, materials and CSS scrim.
- Optional CSS grain texture only; no new WebGL pass.
- All material/AO changes from V3.1–V3.4 share one palette and lighting model.

### Performance implications
- Camera and CSS changes are effectively free.
- No composer avoids an extra fullscreen render and half-float targets.
- New shaders are tier-gated; `lo` keeps current reflection and shadow cadence.
- Re-run all verification scripts after camera changes because `buildPath()` derives crossing waypoints from `cameraConfig()`.

### Visual acceptance criteria
- Pass all ten `verify_lakshya3.mjs` viewports: 1920×1080, 1440×900, 1366×768, 2560×1080, 1024×768 portrait/landscape, 430×932, 390×844, 360×800, 844×390.
- No UI overflows viewport or safe area; no overlap between wordmark, CTA, navigator, status and skip/hold.
- Small-text contrast at least 4.5:1; decorative wordmark exempt.
- All interactive targets at least 44px.
- Reduced-motion screenshots stable over time after UI fades.
- `verify_switching.mjs` remains `ok: true` for rapid clicks, orientation mid-transition, hidden tab and reduced motion.
- Debug telemetry shows no regression greater than 10% versus the captured baseline on the same host.

---

## Verification gates after approval

Only after explicit visual approval of this plan would implementation start. Then each phase would be verified with the existing scripts:

- `client/scripts/verify/verify_entrance.mjs`
- `client/scripts/verify/verify_lakshya3.mjs`
- `client/scripts/verify/verify_switching.mjs`
- `client/scripts/verify/profile_startup.mjs`
- `client/scripts/verify/record_motion.mjs`
- `client/scripts/verify/quality_selftest.mjs`

Evidence presets: `?intro=full|none`, `?delayAbove=14000`, `?reality=below`, `?closeup=arch|sculpture|material|water|depth|b-arch|b-spire|b-caustics|b-depth|b-path|b-surface`, `?altview=1`.

## Approval gate

This plan is the stopping point. No production implementation is authorized yet.
