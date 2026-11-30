# Lakshya 3.0 verification

`verify_lakshya3.mjs` measures the Lakshya 3.0 landing (`/`) of a running build and captures screenshots. No npm dependencies: it uses the locally installed Chrome over CDP and Node's built-in `fetch`/`WebSocket` (Node 22+).

```powershell
cd D:\Lakshya\lakshya\client
npm run build
npx vite preview --port 4173 --strictPort    # leave running in another terminal
node scripts/verify/verify_lakshya3.mjs      # add --quick for desktop only
```

Options: `--url http://localhost:4173`, `--out <empty dir>`, `--chrome <path>`, `--sample-ms 5000`.

Each run writes to a new `client/verification-runs/<timestamp>/` folder (gitignored) and refuses to write into a non-empty folder. The script does not touch application files or the Antigravity evidence folder.

The output has three parts:

- **`report.json`** holds the following measurements:
  - **Cold load:** a fresh temporary Chrome profile per viewport, so both the HTTP cache and the GPU shader cache are empty.
  - **Warm load:** a second navigation in the same profile. `vite preview` sends no cache headers, so a warm load revalidates every file (304 responses) instead of serving it from cache.
  - **Transferred bytes:** total, critical (HTML/JS/CSS/fonts) and scene assets.
  - **Timings:** first contentful paint (the branded loading screen), time until the scene is ready and *Register Interest* is usable, and the longest main-thread block.
  - **Frame timing:** sustained FPS and median, p95 and p99 frame times, sampled after the scene settles.
  - **GPU draw calls and triangles per frame:** every pass is counted, including shadow and water reflection, by hooking WebGL draw calls. `threeInfo*` repeats the app's own `renderer.info` figures, which under-count because the nested reflection render resets them.
  - **DPR and console messages.**
  - **Checks:** the Register Interest dialog, the Below toggle, closeup views and app routes.
- **`<viewport>_requests.json`** lists every request in the cold and warm loads.
- **PNG screenshots** cover each viewport, the closeups, the depth and alternative views, the motion pair, the dialog and the routes.

All results come from desktop headless Chrome with device emulation. They are not physical-device measurements.

The script detects when the scene is ready from `main[data-l3-ready="1"]`. It needs a verification build (see below) for the closeup and alternative views.

## Other tools

- **`profile_startup.mjs`** profiles a cold start: it takes a CPU sampling profile and times every WebGL call by kind (shader, texture, buffer, draw). Run it with `node scripts/verify/profile_startup.mjs --w 1920 --h 1080`. It writes `profile_<w>x<h>.json` and a `.cpuprofile` that opens in Chrome DevTools.
- **`record_motion.mjs`** captures a real-browser screencast while the pointer sweeps and assembles it into an animated WebP with Pillow (`python`).
- **`quality_selftest.mjs`** is a self-test of the adaptive quality governor (`node scripts/verify/quality_selftest.mjs`).

## Verification build

Telemetry (`window.__LAKSHYA3_DEBUG__`) and the camera presets (`?closeup=…`, `?altview=1`) are compiled only into dev builds and into builds made with `VITE_LAKSHYA3_VERIFY=true`. To build and serve a verification build next to the normal production preview:

```powershell
$env:VITE_LAKSHYA3_VERIFY='true'; npx vite build --outDir verification-runs/dist-verify; Remove-Item Env:VITE_LAKSHYA3_VERIFY
npx vite preview --outDir verification-runs/dist-verify --port 4174 --strictPort
node scripts/verify/verify_lakshya3.mjs --url http://localhost:4174 --quick
```

A normal production build (`npm run build`) still passes `verify_lakshya3.mjs`. In that build the closeup views show the hero camera, and the `threeInfo*` and `dpr` values are measured by the script itself.

## Below reality (Checkpoint B)

Below is reachable only in verification builds, through `?reality=below` (plus the `b-arch`, `b-spire`, `b-caustics`, `b-surface`, `b-path` and `b-depth` closeups, and `altview=1`). Normal production builds do not contain the Below code.

```powershell
node scripts/verify/verify_lakshya3.mjs --url http://localhost:4174 --reality below
node scripts/verify/profile_startup.mjs --url http://localhost:4174 --query reality=below
node scripts/verify/record_motion.mjs --url http://localhost:4174 --query reality=below
```

`record_motion.mjs` fails if the captured frames are blank (for example, the loading screen) or static.

## Reality switching (Checkpoint C)

`verify_switching.mjs` runs against a normal production build. It clicks the real Above/Below buttons and reads `main[data-l3-state]` and `main[data-l3-reality]`. It covers:

- switching before Below is ready
- background preparation (long tasks after the scene is ready)
- N full cycles, measuring click-to-motion latency, duration, frame times, draws and triangles
- rapid alternating clicks
- an orientation change mid-transition
- a hidden tab mid-transition (emulated through `document.hidden`)
- reduced motion
- navigating away mid-transition

```powershell
node scripts/verify/verify_switching.mjs --cycles 10
node scripts/verify/verify_switching.mjs --w 390 --h 844 --dpr 3 --cycles 2
node scripts/verify/record_motion.mjs --seconds 8.5 --actions below@800,above@4600
```

The `record_motion.mjs` water-tint timeline (blue-green minus red, per frame) shows Above (< 0) and Below (> 0) segments, so it confirms that the recording really crossed the waterline.
