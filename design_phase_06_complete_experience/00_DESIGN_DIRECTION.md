# Lakshya 3.0 — Next Phase Visual Direction

**Status:** design review only. No production source, database, Git state, configuration or deployment was changed.

## The rejected direction, stated plainly

The three previous proposals turned “Parallel Realism” into a *theme* applied to a website. This direction treats it as a **place** the visitor physically traverses. There is no floating observatory, no inverted neon city, no dashboard, no poster hero, and no grid of generic cards. The site is a single architectural passage: tunnel → gate → Above → waterline crossing → Below → field notes → register → footer.

## Core idea — “One Meridian, Two Conditions”

Lakshya 3.0 is presented as one coastal architectural complex observed in two physical conditions:

- **Above:** late-afternoon limestone, travertine, bronze and titanium under a real sky. The language is survey, fabrication and sunlight.
- **Below:** the same loggias, terraces and meridian spire under water, supported by piers, read through absorption and caustics. The language is depth, record and memory.

Nothing “teleports” between them. The camera moves through a real tunnel, waits at a monumental gate, arrives Above, then descends across the animated waterline. The interface is attached to that movement: it is a **survey instrument**, not a game overlay.

## What is preserved and reused

The visual review uses the production scene as its foundation:

- `src/lakshya3/tunnel.js` — spline tunnel, doors, veil and gateway.
- `src/lakshya3/architecture.js`, `assets.js`, `below.js`, `sculpture.js`, `underwater.js`, `crossing.js` — the same GLB kits, PBR materials, physical sky, water, seabed and waterline composite.
- `src/lakshya3/Lakshya3Scene.js` — the same `ENTRANCE / ABOVE_READY / BELOW_PREPARING / TRANSITION_* / BELOW_READY / RECOVERY` state machine, camera presets and crossing render path.
- `src/lakshya3/InterestModal.jsx`, `interestValidation.js`, `client/src/api.js`, `POST /api/interest`, the admin interest view, rate limiting and duplicate handling — the working registration chain.
- Existing legacy routes, cart/auth/checkout, admin portal and production configuration remain untouched.

The prototype captures still frames directly from the running production scene at 1920×1080 and 390×844. Those frames are the environment layer of the review; they are not newly generated architectural imagery.

## Art direction

### Materials and light

- Above keeps the existing warm coastal light: honey limestone, pale concrete, bronze reveals, brushed titanium spire, dark petrol water. The interface uses warm paper/ink, not black glass.
- Below keeps the deep petrol/turquoise condition, but only as a restrained accent. The dominant surface is still submerged stone. The wordmark becomes an outlined, water-read form.
- The only “glow” is the scene’s own small spire core and plinth ring. The UI does not add neon.

### Typography and hierarchy

- **Outfit Light** for the monumental wordmark and section numerals; **Inter** for reading copy; **JetBrains Mono** for coordinates, section numbers, depths and status.
- Type is anchored to architectural edges: lower-left on desktop arrival, upper third on portrait. It never sits in a centered poster stack.
- Section titles are short and spatial: *Passage*, *Threshold*, *Above*, *Ground Truth*, *Register*, *Descent*, *Below*, *Field Notes*.

### Interface language

- Thin rules, generous negative space, small caps metadata, visible registration numbers, and a live depth/altitude readout.
- The persistent desktop navigation is a **meridian rail**: a top hairline with wordmark, section index and a compact Above/Below control. It never intrudes into the architecture.
- Mobile uses a deliberately different composition: a top status strip, a bottom thumb dock, full-width typographic blocks, and vertically sequenced content. It is not a cropped desktop layout.
- The “Index” is an on-demand editorial drawer, not a hex map, radar, orb constellation or HUD.

## Complete journey

| # | Stage | Environment / interface relationship |
|---|---|---|
| 01 | Tunnel passage | Real tunnel render. Only a passage label, progress rule and Skip. No navigation chrome. |
| 02 | Gateway arrival | Doors/veil at the hold point. Two side labels: Above / Below. Gate acts as the first navigation choice. |
| 03 | Above arrival | Full architectural composition. Wordmark lower-left, waterline navigator right, primary Register Interest action. |
| 04 | Above — Ground Truth | Same space, closer reading frame. Editorial columns about LDCE, physical engineering and the festival. |
| 05 | Above — Discipline Register | Event index as a survey ledger: number, discipline, date, venue, status. Rows breathe over the architecture. |
| 06 | Above — Field Notes | Announcements and festival facts as marginal annotations: dates, 36 events, two days, LDCE campus. |
| 07 | Descent | The existing waterline composite. UI metrics change from altitude to depth; type loses fill and gains outline. |
| 08 | Below arrival | Same architecture from underwater. Outlined wordmark, quiet aquatic typography, no cyan wash. |
| 09 | Below — Submerged Record | The mirrored story: inverted loggias, piers, processional arches and the empty plinth. |
| 10 | Below — Protocol Register | The same event truth presented as submerged protocols, not duplicate data. |
| 11 | Below — Depth Notes | Schedule and notices in a compressed, legible index. |
| 12 | Register Interest | Dossier sheet anchored to the architecture; reality choice flows into the existing `reality` field. |
| 13 | Footer | Survey bench: dates, institution, navigation, credits and a return-to-gateway action. |

## Why it is not a conventional festival site

- Content is revealed **in spatial order**, not as independent pages pretending to be one page.
- Above and Below share one data source and one architecture; only presentation changes.
- Event, schedule and announcement content uses ledger/annotation forms that belong to the environment.
- Navigation is a small instrument layered onto the world, not a site chrome that replaces it.

## Mobile art direction

Portrait is authored around a tall architectural frame:

- Tunnel: narrow passage, vertical progress rule, centre-lower skip.
- Gateway: arch centred, reality choices stacked beneath it.
- Above: wordmark in the upper third; the lower third carries a single editorial block and the action. Waterline rail sits on the right edge.
- Events: large numerals and hairline rows, one column, no horizontal scrolling.
- Descent: depth meter dominates; the environment remains visible behind the type.
- Below: outlined wordmark and a compact reading column; controls remain in the bottom dock.
- Registration: full-screen dossier with sticky action; no small modal.

## Honest limitations of this review

- The review prototype uses captured WebGL stills so every claimed interface state is visually verifiable at exact pixel sizes. It is not a production implementation and does not replace the live state machine.
- The interest form in the prototype validates locally and shows a success state; it intentionally does **not** call the backend or write data.
- Copy for announcements is prototype content derived from the existing event configuration; final announcements must come from the production CMS/site bundle.
- Physical-device testing and motion recording are outside this approval gate.

## Approval gate

Implementation starts only after explicit approval of the visual direction and evidence. The next phase would integrate this interface with the existing `Lakshya3Landing` state machine and API while preserving all completed functionality.
