# 02 — Creative Direction A: Parallel Worlds ("Architectural Twin")

**Interactive Prototype:** `concept-prototypes/concept-a-parallel-worlds.html`  
**Screenshots:** `screenshots/concept_a_desktop_landing_1920x1080.png`, `concept_a_mobile_landing_390x844.png`, `concept_a_desktop_events_1920x1080.png`, `concept_a_desktop_internal_1920x1080.png`

---

## 1. Narrative & Visual Identity
Two architectural strata share a single horizon: **Warm Travertine Stone** (physical campus heritage and hardware craft) and **Brushed Titanium** (computational precision), bridged by a **Signal Brass datum beam**.

- **Colour Palette:**
  - Obsidian Slate `#141619` (canvas & primary ground)
  - Warm Limestone `#EAE5DC` (primary editorial ink & high-contrast transactional surface)
  - Travertine `#C7B8A1` (secondary body copy)
  - Burnt Sienna `#B8532A` (primary CTA & accent)
  - Brushed Titanium `#8E96A0` (metadata & secondary borders)
  - Signal Brass `#D4A359` (active state & datum line)
- **Typography:** Editorial Display Serif (`Georgia` / `Instrument Serif` / `Cormorant`) + Clean Sans (`Inter`) + Technical Monospace (`JetBrains Mono`).
- **Materials & Lighting (3D):** `MeshStandardMaterial` travertine (`roughness: 0.85, metalness: 0.05`) vs. anodized titanium (`roughness: 0.25, metalness: 0.88`) with warm directional sunlight (`PCFSoftShadowMap`) and cool rim light.
- **Camera & Interaction:** Gentle pointer parallax (`lerp`) on desktop; touch/tilt-free static or subtle drift on mobile; zero scroll-jacking.
- **Multi-Device Adaptation:**
  - *Desktop/Ultrawide (`1920×1080`–`3840×2160`):* Two-column asymmetric split — editorial typography left, architectural colonnade right.
  - *Tablet (`768×1024`, `1024×768`):* Stacked editorial band with elevated camera (`y + 0.8`).
  - *Mobile (`320×568`, `390×844`):* Single-column flow with top nav bar (`>=44px` targets) and zero bottom-CTA overlap.
- **Pros / Cons:**
  - *Pros:* Timeless museum/architectural polish, zero AI-neon clichés, crisp high-contrast limestone cards for Checkout/Profile, low GPU cost (~16 box meshes + 1 shadow light).
  - *Cons:* Requires custom serif pairing discipline to feel tech-forward rather than purely classical.

