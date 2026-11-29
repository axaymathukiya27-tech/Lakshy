# Transition Storyboards — Dimensional & Page Transitions

## Storyboard 1: Landing → Events Catalogue
1. **Trigger:** User clicks `Explore Disciplines` or selects `02 / Events` in top/bottom nav.
2. **0ms – 250ms:** Foreground hero typography fades and translates along `Z`-axis (`opacity: 0`, `translateY(-12px)`).
3. **150ms – 650ms:** Persistent `SceneStage` camera smoothly interpolates (`lerp`) from Hero framing (`[6, 4.2, 11]`) to Events elevation (`[0, 5.5, 14]`); in Concept A/B, the datum/clipping plane sweeps across the monoliths.
4. **450ms – 750ms:** Events catalogue grid mounts with staggered reveal (`<= 30ms` per item, skipped if `prefers-reduced-motion: reduce`).

## Storyboard 2: Events Catalogue → Event Details (`/events/:slug`)
1. **Trigger:** User clicks an event row/card.
2. **0ms – 200ms:** URL updates via History API (`/events/:slug`); `SceneStage` dims background directional light by `40%` to prioritize reading contrast.
3. **150ms – 350ms:** High-contrast Event Details sheet/panel slides in (`z-50`) with accessible focus trap and `Esc` / Back button support.

## Storyboard 3: Reduced Motion (`prefers-reduced-motion: reduce`)
- Camera interpolation snaps immediately (`duration: 0ms`); 3D scene renders a single crisp static frame on load/resize; zero continuous RAF loops.

