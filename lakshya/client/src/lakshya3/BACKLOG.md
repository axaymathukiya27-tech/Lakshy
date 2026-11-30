# Lakshya 3.0: visual refinement backlog

## Addressed in V1

| Area | V1 change |
|---|---|
| Sky and light | A physical late-afternoon sky with clouds (three `Sky`) also provides the environment lighting through PMREM. The sun rakes from front-right, light is warm and shadows are cool, and the coastal haze is warm. The HDRI and backdrop downloads were dropped. |
| Materials | Limestone is a desaturated, lower-contrast derivative of the travertine scan, which replaces the yellow banding. Glass bays were added, along with world-space macro variation that breaks tiling, faint vertical streaking, and a dark wet line plus contact darkening at the waterline. |
| Architecture | The loggia is rebuilt as an open pavilion: a slotted pylon, round columns, a low wall with a vertical fin screen in front of a recessed glass bay, a thin canopy with a bronze light line, and a set-back roof pavilion with a glass ribbon window. |
| Terrain | Triplanar scanned coastal rock (Poly Haven, CC0), with ridged crests, strata ledges and a muted maquis tint. |
| Water | Deeper colour, finer ripples, a warm sun specular, and a reflection of the physical sky. |
| Meridian Spire | Two braided, tapering titanium and bronze ribbons (8 m) around a faceted core with a single halo. Below, the same form is inverted in pearl and verdigris with a glowing core. |
| Below | A petrol-blue and turquoise palette. Stone is muted limestone with subtle sea-stone relief, so the cobble pattern is gone. Every sunk terrace stands on piers, the rocks rest on the seabed, a glow ring sits on the plinth, and the Snell window is brighter. |
| Interface | A monumental Outfit wordmark, a mono kicker and the Coming Soon line, a text-led Register Interest action with an arrow orb, and a vertical waterline navigator with a live altitude marker. Below uses an outlined, aquatic variant. Portrait and landscape layouts and safe areas are handled. |

## Still open: artistic limits of the automated pipeline

| Area | Current state | Needs |
|---|---|---|
| Hero architecture | Blender box modelling from code. It is clean and articulated, but has no hand-sculpted ornament, chamfered stone joints or baked AO. | A modelled architectural kit with authored UVs and baked ambient occlusion, made by an artist or bought from a licensed kit. |
| Terrain silhouettes | Procedural fBm with triplanar scan texture. It holds up at mid-distance, but the forms are still generic up close. | A sculpted or eroded heightmap (Gaea, World Machine or Blender), or a single large scanned cliff set dressed to the composition. |
| Vegetation | Three fern instances on the desktop tier only. | Coastal shrubs and grasses with alpha cards in a few clusters, kept within budget. |
| Contact shadows | Shadow maps plus a shader wet line. | Baked AO or SSAO on capable devices. |
| Surface from below | An analytic Snell window plus ripple sheen. | Sun-disc refraction and caustic shimmer on the underside. |
| Mobile art direction | Dedicated wordmark and navigator layout, with the same scene camera family. | Portrait-specific camera compositions for both realities. |
| Colour grading | ACES plus per-medium exposure and CSS scrims. | A per-reality LUT pass. |

## Technical notes

- **Waterline crossing:** an approximation. It renders the scene twice into half-float targets at 75% size and composites them with a lens-distance mask (see `crossing.js`).
- **Profiling host:** all frame-rate figures come from headless Chrome on an integrated AMD GPU. Physical-device testing is still pending.
