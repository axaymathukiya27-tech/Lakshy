# Phase 01A-R2 — 3D Asset & Tooling Strategy

## 1. Tooling Audit (Verified on Machine)
- **Blender:** **Not installed** (`C:\Program Files\Blender Foundation` = `False`, `blender` CLI not found).
- **External `.glb` / `.gltf` Models:** None exist in `D:\Lakshya\lakshya` or `D:\Lakshya\lakshya-admin`.
- **Available In-Repo Assets:**
  - `three` (`^0.183.2`) + JSM modules (`RoomEnvironment`, `RoundedBoxGeometry`, `EffectComposer`, `OutputPass`).
  - Real LDCE campus photography: `D:\Lakshya\lakshya\client\src\assets\ldce\ldce1.jpg` (sunset campus), `ldce3.jpg` (red-brick heritage workshop building).

## 2. R2 Asset Strategy (Within Read-Only / No-Install Rules)
1. **Use Real Campus Textures:** Map `ldce3.jpg` and procedural masonry/concrete normal & roughness textures onto sculpted architectural colonnade bays so the lower physical world unmistakably evokes LDCE.
2. **Custom Procedural Architectural Assemblies:** Construct multi-part colonnade bays (plinths, recessed window frames, cornices, trusses, and the central Events Dimensional Gateway) rather than single boxes or spheres.
3. **Production Blocker / Recommendation for Phase 01D+:** For production-grade hero sculptures (e.g., custom rover, humanoid/drone centerpiece, or photogrammetry scan of LDCE's main building), **authoring compressed Draco `.glb` models in Blender** (or commissioning bespoke glTF assets) is recommended and explicitly flagged as a tooling gap on this machine.

