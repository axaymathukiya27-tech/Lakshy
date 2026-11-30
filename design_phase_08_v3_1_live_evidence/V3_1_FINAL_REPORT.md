# V3.1 final evidence report

**Status:** implementation complete; stopped at the V3.1 visual approval gate. No deploy, push, database write, or V3.2 work was performed.

## Live preview

- Production build: <http://127.0.0.1:4177/>
- Live source/verification preview: <http://127.0.0.1:4176/>

Both are local live browser URLs, not concept images or static mock-ups.

## What changed

1. **Every fresh document load now plays the full entrance.**
   - `entrance.js`: `readSeen()` is a no-op, `markSeen()` no longer writes storage, and `entranceMode()` returns `full` for ordinary loads.
   - Reduced motion still returns `none`.
   - Verification builds still honor `?intro=full` and `?intro=none`.
   - `Lakshya3Scene.js`: removed the `markSeen()` call/import.
   - Only the legacy key name remains in source; the app no longer reads or writes it.

2. **Tunnel visual upgrade, in place.**
   - `tunnel.js`: coherent procedural albedo/height/roughness families for stone, titanium, and bronze; enriched PMREM-only studio environment; bevelled merged detail; continuous baseboards/shadow reveals/inlays; refined gateway veil shader.
   - Added tier gates in `quality.js`: high tier gets fine maps, bevelled substantial detail, and 32-segment ribs; low tier keeps cheaper maps, plain boxes, and 20-segment ribs.
   - Visual-only camera feel in `Lakshya3Scene.js`: softer two-band tremor, lower speed-scaled FOV (58→74 instead of 60→82), lower hold FOV/lamp values. Position progress, event distances, callbacks, state machine, and crossing contract were not changed.
   - A first visual pass was measured too heavy and was tightened: tunnel geometry fell from 133,300 to 50,548 triangles, and production frame timing returned to baseline.

3. **Verification scripts updated.**
   - `verify_lakshya3.mjs`, `verify_switching.mjs`, `profile_startup.mjs`, `record_motion.mjs` now use `?intro=none` for fast no-entrance verification states instead of seeding `localStorage`.
   - `verify_entrance.mjs` repeat scenario now asserts that the legacy seen key is ignored and the entrance still plays.

## Behavior evidence

From `final_verify/entrance/entrance.json` (verification-enabled production build):

| Scenario | Result |
| --- | --- |
| Fresh full entrance | reached `ENTRANCE`, usable in 8,494 ms, entrance duration 7,092 ms |
| Repeat with legacy seen key | entrance played; `oldSeenKeyIgnored: true`; usable in 8,209 ms |
| Skip button | usable in 3,103 ms |
| Escape key | skipped successfully |
| Reduced motion | no entrance; usable in 1,716 ms |
| Orientation change | passed |
| Navigate away / revisit | legacy route rendered; revisit entered again |
| Console errors / failed requests | 0 / 0 |

From `final_production2/entrance/entrance.json` (normal production build): all six scenarios passed, including repeat-with-legacy-key playing the entrance, reduced motion skipping, Skip/Escape, orientation, and navigation. No console or network errors.

## Recordings and before/after comparison

Recorded from real live Chrome sessions with CDP screencast and encoded to H.264 MP4:

- Before: `baseline/{desktop_full,mobile_full,desktop_hold,mobile_hold}/entrance.mp4`
- After, normal production build: `final/{desktop_full,mobile_full,desktop_hold,mobile_hold}/entrance.mp4`
- After, verification build: `final_verify/{desktop_full,mobile_full,desktop_hold,mobile_hold}/entrance.mp4`

All twelve recordings completed with zero captured browser errors. Each case also has `capture.json` with frame counts, duration, rendered/moving-frame percentages, and final DOM state.

The screencast itself is too heavy at 1920×1080 SwiftShader to reach the held gateway frame, so the held frame was captured with a direct screenshot instead:

- Before: `baseline/desktop_hold/gateway_hold.png`
- After: `final_verify/gateway_stills/desktop_gateway_hold.png` and `mobile_gateway_hold.png`
- Side-by-side: `comparison_gateway_hold.png`
- Both held frames were captured at the same tunnel position: `s = 217.6`, `L = 239.8`.

## Production-build performance

Baseline source: `lakshya/client/verification-runs/entrance-1920x1080-2026-11-30T08-20-42-494Z/entrance.json`  
Final: `final_production2/entrance/entrance.json`

| Metric | Baseline | V3.1 final | Result |
| --- | ---: | ---: | --- |
| Time to usable | 11,156 ms | 8,419 ms | improved |
| Entrance duration | 7,027 ms | 7,054 ms | preserved |
| Sustained FPS during entrance | 97.7 | 89.2 | slightly lower |
| Frame p50 | 7.0 ms | 7.1 ms | same |
| Frame p95 | 20.8 ms | 20.9 ms | same |
| Frame p99 | 27.8 ms | 27.9 ms | same |
| Frames over 50 ms | 3 | 2 | improved |
| Draw calls p50 | 95 | 91 | improved |
| Max triangles | 388,863 | 438,843 | +12.9%, intentional added detail |
| Long tasks | 1 | 2 | similar |
| Longest task | 58 ms | 92 ms | slightly higher |

This is a headless Chrome desktop measurement (ANGLE/D3D11). Mobile evidence is Chrome device emulation, **not** physical-device testing.

## Viewport / interaction regression

`final_verify/viewports/report.json`:

- 10 viewports passed: desktop, laptop, ultrawide, tablet, and four mobile sizes.
- No non-warning console errors or failed requests in any viewport.
- Cold ready times: 1,711–2,710 ms; warm ready times: 581–1,652 ms.
- Sustained FPS range: 35.5 (ultrawide emulation) to 140.2 (mobile landscape emulation).
- Six close-ups, alternative view, four routes, registration dialog, Below button, reduced-motion static state: all present/passed.

`final_verify/switching_desktop_retry/switching.json` and `switching_mobile/switching.json`:

- Early Below click shows preparing feedback, then arrives.
- Six switch cycles per viewport, all successful.
- Rapid alternating clicks settle on the last request.
- Mid-transition orientation change and hidden-tab visibility change settle correctly.
- Reduced motion cuts without a camera journey.
- Navigation during transition and legacy route: no new errors.
- Zero console errors and zero failed requests.

## Backend regression

Command: `NODE_OPTIONS=--experimental-vm-modules npx jest --runInBand --forceExit --silent`

- 3 suites passed, 3 suites failed.
- 42 tests passed, 16 failed.
- All 16 failures are the same environmental blocker: `mongod binary not found at C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe`.
- This matches the pre-change baseline. No database was started, connected to a production instance, or modified.
- Saved results: `backend_after.json`, `backend_after.log`.

## Notes on invalid runs

Two runs are preserved for transparency but are not used as pass evidence:

- `final_production/`: preview server was terminated mid-run; all scenarios show connection refused.
- `switching_desktop/`: 10-cycle run stalled after its first screenshot when its preview server was terminated. It was replaced by the successful 3-cycle desktop run.

## Gate

V3.1 is ready for visual approval. Stopping here. No V3.2 work has begun.
