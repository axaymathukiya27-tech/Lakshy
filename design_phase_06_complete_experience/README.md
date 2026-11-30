# Lakshya 3.0 — Complete Visual Experience (Design Review)

**Status:** awaiting explicit visual approval. No production source, database, Git state, configuration or deployment was changed.

## What to review

1. `00_DESIGN_DIRECTION.md` — the complete spatial, typographic and interaction rationale.
2. `prototype/index.html` — standalone, scrollable visual prototype. Open it in a browser at 1920×1080 and again at 390×844.
3. `evidence/` — captured frames from the real production Three.js scene and from the prototype:
   - Above / Below comparison, desktop and portrait.
   - Tunnel → Gateway → Above sequence.
   - Above → Descent → Below sequence.
   - Complete desktop and mobile scroll journeys.
   - Navigation index and registration interaction states.
4. `evidence/board_*.png` — compiled comparison and sequence sheets for quick approval.

## What this is

- A **visual proposal** built around the existing Lakshya 3.0 scene: the same tunnel, gate, Above architecture, spire, waterline crossing, Below world and state machine.
- A **single continuous journey**, not a hero section or a conventional festival landing page.
- A **non-production prototype**. The environment layer uses actual frames captured from the running scene; the interface layer is HTML/CSS/JS in an isolated folder.
- A **local-only form demonstration**. It validates and shows a success state but sends no data.

## What this is not

- Not an implementation in `lakshya/client/src` or `lakshya/server/src`.
- Not a database change, Git operation or deployment.
- Not a replacement of the existing registration API, admin interest view, cart/auth/checkout, legacy routes or production configuration.
- Not a claim that motion, device performance and accessibility have been fully production-tested.

## Journey shown

Passage → Threshold → Above arrival → Ground Truth → Discipline Register → Field Notes → Descent → Below arrival → Submerged Record → Protocol Register → Depth Notes → Register Interest → Footer.

## Approval boundary

If approved, the next phase will translate this visual system into `Lakshya3Landing.jsx`, `lakshya3.css` and the existing registration chain while preserving the production scene, state machine and backend. Until then, nothing in production is modified.
