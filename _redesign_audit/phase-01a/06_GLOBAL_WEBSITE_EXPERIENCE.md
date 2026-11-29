# 06 — Global Website Experience (All Pages & Portals)

Every page contributes to **Parallel Realism** without repeating the same layout or obstructing essential workflows (PR-01, PR-13, PR-15):

## 1. Public Experience (`lakshya`)
- **Landing / Hero:** Full-bleed `SceneStage` with asymmetric editorial typography, live festival status, and unobstructed primary CTA.
- **About / Legacy:** Tactile architectural storytelling pairing optimized LDCE campus photography (`ldce1-3`, `principal`) with spatial depth markers.
- **Timeline / Schedule:** Interactive horizontal/vertical chronological axis — no hardcoded `heritage`/`modern` toggles.
- **Events Catalogue:** Filterable discipline index (Coding, Robotics, Hackathon, Design, Quiz, Workshops) with crisp metadata rows/cards, zero scroll-time `getBoundingClientRect` thrashing, and direct cart/detail actions.
- **Event Details (`/events/:slug`):** Dedicated two-column specification sheet (overview, rules, team size, fee, live spots, add-to-cart/register) with dimmed background 3D lighting for reading focus.
- **Team & Sponsorship:** Editorial roster & clean monochrome/color-calibrated partner grid.
- **FAQs & Rulebook:** Keyboard-accessible (`Enter`/`Space`/ARIA) accordion & searchable rulebook drawer.
- **Transactional Pages (Login, SignUp, OTP, Profile, Cart, Checkout, Hackathon Checkout, Payment Success, QR Tickets, Accommodation, Alumni):**
  - High-contrast **light-on-paper or crisp dark-on-slate** structured forms (`>=48px` inputs/buttons, clear inline validation, zero distracting 3D motion behind form fields).
- **Loading, Error & Empty States:** Theme-consistent architectural skeleton/grid states, clear retry actions, and WebGL-free error boundaries.

## 2. Admin & Coordinator Portals (`lakshya-admin`)
- Inherit the approved **Parallel Realism** color tokens, typography scale, and crisp hairline borders (`0px–4px` or `8px` consistent radius), **without** 3D WebGL backgrounds or cinematic transitions, prioritizing table density, QR scanning speed, and operational clarity.

