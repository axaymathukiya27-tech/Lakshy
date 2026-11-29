# Phase 01A-R2 — Art Direction & Environment Storyboard

## 1. Visual Concept: "The Inverted LDCE Meridian"
Rather than floating geometric primitives or a conventional website over a 3D canvas, **Parallel Realism** is expressed as **two complete architectural & technological worlds coexisting in inverted gravity**:

1. **Physical Reality (Lower Horizon):** Grounded in L.D. College of Engineering's real campus identity (`ldce3.jpg` / `ldce1.jpg`): warm terracotta-red masonry colonnades, tall gridded heritage workshop windows, concrete plinths, and golden-hour sunlight casting real shadows.
2. **Alternate Technological Reality (Upper Inverted Horizon):** Suspended upside-down directly above the promenade is the technological twin of the campus — dark anodized structures, exposed structural trusses, and luminous cyan/amber telemetry conduits defying gravity.
3. **The Intersection:** A reflective obsidian-mercury meridian plane separates and mirrors both worlds.

---

## 2. Environment Storyboard (Entry → Discovery → Events Transition)

| Stage | Visitor Sees | Camera & World Behavior | Interaction |
|---|---|---|---|
| **1. Arrival (`scroll = 0`)** | Looking down the sunlit LDCE promenade with its inverted technological twin hanging overhead; bold editorial title `LAKSHYA 26` integrated into the horizon. | Wide architectural framing; subtle pointer/tilt parallax; golden-hour directional shadows. | Scroll, drag, or tap `Index` / any 3D Landmark. |
| **2. Spatial Discovery (`scroll 0 → 1`)** | Camera glides down the promenade past **6 Spatial Landmarks** (`About`, `Events`, `Timeline`, `Team`, `Sponsors`, `Register`) anchored in 3D space. | Smooth spline/linear `Z`-axis progression (`z: 14 → -4`); inverted structures counter-shift overhead. | Click/tap any projected 3D landmark pin or use keyboard `Tab` / `Index`. |
| **3. Transition to Events** | Selecting **Events** (either the central Dimensional Gateway in 3D or in the on-demand `Index`) initiates a portal fly-through. | Camera accelerates smoothly into the central gateway (`z → -10`), upper & lower realities converge, revealing the Events Threshold state. | `← Return to Meridian` reverses the transition cleanly. |

---

## 3. Multi-Device Adaptation
- **Desktop / Laptop / Ultrawide (`>=1024px`):** Wide cinematic promenade (`FOV 44°`), 3D projected landmark pins positioned cleanly in screen space with viewport clamping so none ever clip off-screen.
- **Tablet (`768px–1023px`) & Mobile (`320px–767px`):** Independent vertical-first camera framing (`FOV 58°`), natural vertical scroll driving `Z`-axis progression, and sequentially revealed destination cards/actions (`>=48px` touch targets) with zero permanent top/side nav bars.
- **Reduced Motion & No-WebGL Fallback:** Static high-contrast architectural horizon illustration/gradient with full keyboard-accessible destination links.

